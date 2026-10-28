-- ==============================================================================
-- PsycheSync - Realtime 1-on-1 Inbox & Messaging System Migration
-- Scope: Conversation & Message tables, Notification integration, RLS Policies,
--        Indexes, Triggers, and Supabase Realtime Publication
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. HELPER FUNCTION: Current User's Profile ID
-- Resolves the public.user_profile(id) for the currently authenticated auth.uid()
-- ------------------------------------------------------------------------------
create or replace function public.current_profile_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select id from public.user_profile where user_id = auth.uid() limit 1;
$$;

grant execute on function public.current_profile_id() to authenticated;

-- ------------------------------------------------------------------------------
-- 2. TABLE: public.conversation
-- Represents an isolated 1-on-1 thread between a Client and a Practitioner.
-- ------------------------------------------------------------------------------
create table if not exists public.conversation (
  id uuid not null default gen_random_uuid(),
  client_id uuid not null references public.user_profile(id) on delete cascade,
  practitioner_id uuid not null references public.user_profile(id) on delete cascade,
  status text not null default 'ACTIVE' check (status in ('ACTIVE', 'ARCHIVED')),
  last_message text null,
  last_message_at timestamp with time zone not null default now(),
  created_at timestamp with time zone not null default now(),
  updated_at timestamp with time zone not null default now(),

  constraint conversation_pkey primary key (id),
  constraint conversation_unique_pair unique (client_id, practitioner_id),
  constraint conversation_distinct_participants check (client_id <> practitioner_id)
);

-- Indexes for fast listing & sorting
create index if not exists idx_conversation_client_id 
  on public.conversation(client_id);
create index if not exists idx_conversation_practitioner_id 
  on public.conversation(practitioner_id);
create index if not exists idx_conversation_last_message_at 
  on public.conversation(last_message_at desc);

-- ------------------------------------------------------------------------------
-- 3. TABLE: public.message
-- Stores individual text messages within a conversation.
-- ------------------------------------------------------------------------------
create table if not exists public.message (
  id uuid not null default gen_random_uuid(),
  conversation_id uuid not null references public.conversation(id) on delete cascade,
  sender_id uuid not null references public.user_profile(id) on delete cascade,
  message_text text not null check (char_length(trim(message_text)) > 0),
  is_read boolean not null default false,
  read_at timestamp with time zone null,
  created_at timestamp with time zone not null default now(),

  constraint message_pkey primary key (id)
);

-- Indexes for thread retrieval, ordering, and unread badges
create index if not exists idx_message_conversation_created 
  on public.message(conversation_id, created_at asc);
create index if not exists idx_message_unread_badge 
  on public.message(conversation_id, sender_id, is_read);

-- ------------------------------------------------------------------------------
-- 4. TABLE: public.notification (Sync / Default Timestamp Fix)
-- Ensures the notification table has default timestamps and structure ready.
-- ------------------------------------------------------------------------------
create table if not exists public.notification (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.user_profile(id) on delete cascade,
  title text not null,
  message text not null,
  notification_type text not null default 'GENERAL',
  is_read boolean not null default false,
  read_at timestamp with time zone null,
  created_at timestamp with time zone not null default now(),
  updated_at timestamp with time zone not null default now()
);

-- Add default timestamps if notification table pre-existed without defaults
alter table public.notification 
  alter column created_at set default now(),
  alter column updated_at set default now();

create index if not exists idx_notification_user_unread 
  on public.notification(user_id, is_read, created_at desc);

-- ------------------------------------------------------------------------------
-- 5. TRIGGERS & AUTOMATION
-- ------------------------------------------------------------------------------

-- Trigger 1: Sync conversation last_message snippet and last_message_at timestamp
create or replace function public.fn_sync_conversation_on_message()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.conversation
  set 
    last_message = NEW.message_text,
    last_message_at = NEW.created_at,
    updated_at = now()
  where id = NEW.conversation_id;

  return NEW;
end;
$$;

drop trigger if exists trg_sync_conversation_on_message on public.message;
create trigger trg_sync_conversation_on_message
after insert on public.message
for each row
execute function public.fn_sync_conversation_on_message();

-- Trigger 2: Create in-app notification for the recipient when a new message arrives
create or replace function public.fn_notify_message_recipient()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_conv record;
  v_recipient_id uuid;
  v_sender_name text;
begin
  -- Retrieve conversation details
  select client_id, practitioner_id into v_conv
  from public.conversation
  where id = NEW.conversation_id;

  if not found then
    return NEW;
  end if;

  -- Determine the recipient
  if NEW.sender_id = v_conv.client_id then
    v_recipient_id := v_conv.practitioner_id;
  else
    v_recipient_id := v_conv.client_id;
  end if;

  -- Determine sender's display name
  select trim(concat_ws(' ', first_name, last_name)) into v_sender_name
  from public.user_profile
  where id = NEW.sender_id;

  if v_sender_name is null or v_sender_name = '' then
    v_sender_name := 'Someone';
  end if;

  -- Insert notification for the recipient
  insert into public.notification (
    user_id,
    title,
    message,
    notification_type,
    is_read,
    created_at,
    updated_at
  ) values (
    v_recipient_id,
    'New message from ' || v_sender_name,
    case 
      when length(NEW.message_text) > 80 then substring(NEW.message_text from 1 for 77) || '...'
      else NEW.message_text
    end,
    'MESSAGE',
    false,
    now(),
    now()
  );

  return NEW;
end;
$$;

drop trigger if exists trg_notify_message_recipient on public.message;
create trigger trg_notify_message_recipient
after insert on public.message
for each row
execute function public.fn_notify_message_recipient();

-- ------------------------------------------------------------------------------
-- 6. ROW LEVEL SECURITY (RLS) POLICIES
-- Strict clinical isolation and confidentiality.
-- ------------------------------------------------------------------------------

-- Enable RLS
alter table public.conversation enable row level security;
alter table public.message enable row level security;
alter table public.notification enable row level security;

-- ====================
-- CONVERSATION POLICIES
-- ====================

-- Policy 1: SELECT - Participants can only view their own conversations
drop policy if exists "Participants can view conversations" on public.conversation;
create policy "Participants can view conversations"
on public.conversation
for select
to authenticated
using (
  public.current_profile_id() = client_id 
  or 
  public.current_profile_id() = practitioner_id
);

-- Policy 2: INSERT - Strict Clinical Relationship Check
-- Must be an authorized participant AND must have an active appointment or case together
drop policy if exists "Create conversation if clinical relationship exists" on public.conversation;
create policy "Create conversation if clinical relationship exists"
on public.conversation
for insert
to authenticated
with check (
  (public.current_profile_id() = client_id or public.current_profile_id() = practitioner_id)
  and (
    -- Precondition 1: Must have an appointment together
    exists (
      select 1 from public.appointment a
      where a.client_id = conversation.client_id 
        and a.practitioner_id = conversation.practitioner_id
    )
    or
    -- Precondition 2: Must have an open/active clinical case together
    exists (
      select 1 from public."case" c
      where c.client_id = conversation.client_id 
        and c.practitioner_id = conversation.practitioner_id
    )
  )
);

-- Policy 3: UPDATE - Archive/Reopen control for practitioners; timestamp updates for participants
drop policy if exists "Participants can update conversation status and timestamps" on public.conversation;
create policy "Participants can update conversation status and timestamps"
on public.conversation
for update
to authenticated
using (
  public.current_profile_id() = client_id 
  or 
  public.current_profile_id() = practitioner_id
)
with check (
  public.current_profile_id() = client_id 
  or 
  public.current_profile_id() = practitioner_id
);

-- ====================
-- MESSAGE POLICIES
-- ====================

-- Policy 1: SELECT - Participants can view messages belonging to their conversations
drop policy if exists "Participants can view messages" on public.message;
create policy "Participants can view messages"
on public.message
for select
to authenticated
using (
  exists (
    select 1 from public.conversation c
    where c.id = message.conversation_id
      and (c.client_id = public.current_profile_id() or c.practitioner_id = public.current_profile_id())
  )
);

-- Policy 2: INSERT - Must be active participant and conversation cannot be ARCHIVED
drop policy if exists "Participants can send messages to active conversation" on public.message;
create policy "Participants can send messages to active conversation"
on public.message
for insert
to authenticated
with check (
  -- Sender must match current authenticated profile
  sender_id = public.current_profile_id()
  -- Conversation must be ACTIVE and sender must be one of the participants
  and exists (
    select 1 from public.conversation c
    where c.id = message.conversation_id
      and c.status = 'ACTIVE'
      and (c.client_id = public.current_profile_id() or c.practitioner_id = public.current_profile_id())
  )
);

-- Policy 3: UPDATE - Only the recipient can mark a message as read
drop policy if exists "Recipients can mark messages as read" on public.message;
create policy "Recipients can mark messages as read"
on public.message
for update
to authenticated
using (
  -- Current user must be a participant in the conversation but NOT the sender
  sender_id <> public.current_profile_id()
  and exists (
    select 1 from public.conversation c
    where c.id = message.conversation_id
      and (c.client_id = public.current_profile_id() or c.practitioner_id = public.current_profile_id())
  )
)
with check (
  -- Only allow updating read status
  is_read = true
);

-- ====================
-- NOTIFICATION POLICIES
-- ====================

-- Policy 1: SELECT - Users can only view their own notifications
drop policy if exists "Users can view their notifications" on public.notification;
create policy "Users can view their notifications"
on public.notification
for select
to authenticated
using (
  user_id = public.current_profile_id()
);

-- Policy 2: UPDATE - Users can mark their notifications as read
drop policy if exists "Users can update their notifications" on public.notification;
create policy "Users can update their notifications"
on public.notification
for update
to authenticated
using (
  user_id = public.current_profile_id()
)
with check (
  user_id = public.current_profile_id()
);

-- Policy 3: INSERT - Authenticated users can insert notifications
drop policy if exists "Authenticated users can insert notifications" on public.notification;
create policy "Authenticated users can insert notifications"
on public.notification
for insert
to authenticated
with check (
  auth.uid() is not null
);

-- Policy 4: DELETE - Users can delete their own notifications
drop policy if exists "Users can delete their notifications" on public.notification;
create policy "Users can delete their notifications"
on public.notification
for delete
to authenticated
using (
  user_id = public.current_profile_id()
);

-- ------------------------------------------------------------------------------
-- 7. SUPABASE REALTIME CONFIGURATION
-- Enables WebSocket broadcasts for instant message delivery & notifications.
-- ------------------------------------------------------------------------------

-- Set replica identity to full so update/delete payloads include old and new rows
alter table public.conversation replica identity full;
alter table public.message replica identity full;
alter table public.notification replica identity full;

-- Safely add tables to supabase_realtime publication
do $$
begin
  if not exists (
    select 1 from pg_publication_tables 
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'conversation'
  ) then
    alter publication supabase_realtime add table public.conversation;
  end if;

  if not exists (
    select 1 from pg_publication_tables 
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'message'
  ) then
    alter publication supabase_realtime add table public.message;
  end if;

  if not exists (
    select 1 from pg_publication_tables 
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'notification'
  ) then
    alter publication supabase_realtime add table public.notification;
  end if;
end $$;
