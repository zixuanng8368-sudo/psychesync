-- ==============================================================================
-- PsycheSync - In-App Notification System Migration
-- Scope: Notification table enhancements, deep-link column, indexes, RLS,
--        triggers, and Supabase Realtime publication.
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. TABLE: public.notification
-- Ensure table and columns exist with correct defaults
-- ------------------------------------------------------------------------------
create table if not exists public.notification (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.user_profile(id) on delete cascade,
  title text not null,
  message text not null,
  notification_type text not null default 'GENERAL',
  link text null,
  is_read boolean not null default false,
  read_at timestamp with time zone null,
  created_at timestamp with time zone not null default now(),
  updated_at timestamp with time zone not null default now()
);

-- Ensure link column exists if the table already existed
alter table public.notification 
  add column if not exists link text null;

-- Ensure default timestamps
alter table public.notification 
  alter column created_at set default now(),
  alter column updated_at set default now();

-- ------------------------------------------------------------------------------
-- 2. INDEXES FOR PERFORMANCE
-- ------------------------------------------------------------------------------
create index if not exists idx_notification_user_unread 
  on public.notification(user_id, is_read, created_at desc);

create index if not exists idx_notification_user_created 
  on public.notification(user_id, created_at desc);

-- ------------------------------------------------------------------------------
-- 3. ROW LEVEL SECURITY (RLS) POLICIES
-- ------------------------------------------------------------------------------
alter table public.notification enable row level security;

-- SELECT: Users can only view their own notifications
drop policy if exists "Users can view their notifications" on public.notification;
create policy "Users can view their notifications"
on public.notification
for select
to authenticated
using (
  user_id = public.current_profile_id()
);

-- UPDATE: Users can mark their notifications as read or update their own notifications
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

-- DELETE: Users can delete/dismiss their own notifications
drop policy if exists "Users can delete their notifications" on public.notification;
create policy "Users can delete their notifications"
on public.notification
for delete
to authenticated
using (
  user_id = public.current_profile_id()
);

-- INSERT: Authenticated users / system can insert notifications
drop policy if exists "Authenticated users can insert notifications" on public.notification;
create policy "Authenticated users can insert notifications"
on public.notification
for insert
to authenticated
with check (
  true
);

-- ------------------------------------------------------------------------------
-- 4. TRIGGERS & AUTOMATION
-- Auto-dispatch in-app notification when a new message arrives with role-aware link
-- ------------------------------------------------------------------------------
create or replace function public.fn_notify_message_recipient()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_conv record;
  v_recipient_id uuid;
  v_recipient_role text;
  v_sender_name text;
  v_target_link text;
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

  -- Determine recipient role to construct target deep link
  select role into v_recipient_role
  from public.user_profile
  where id = v_recipient_id;

  if v_recipient_role = 'CLIENT' then
    v_target_link := '/portal/inbox?id=' || NEW.conversation_id::text;
  else
    v_target_link := '/dashboard/inbox?id=' || NEW.conversation_id::text;
  end if;

  -- Insert notification for the recipient
  insert into public.notification (
    user_id,
    title,
    message,
    notification_type,
    link,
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
    v_target_link,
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
-- 5. SUPABASE REALTIME CONFIGURATION
-- ------------------------------------------------------------------------------
alter table public.notification replica identity full;

do $$
begin
  if not exists (
    select 1 from pg_publication_tables 
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'notification'
  ) then
    alter publication supabase_realtime add table public.notification;
  end if;
end $$;
