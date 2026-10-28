-- ==============================================================================
-- PsycheSync: Notification Row Level Security (RLS) & RPC Function Migration
-- Run this script in the Supabase Dashboard -> SQL Editor
-- ==============================================================================

-- 1. Ensure RLS is active on the notification table
alter table public.notification enable row level security;

-- 2. SELECT: Users can only read their own notifications
drop policy if exists "Users can view their notifications" on public.notification;
create policy "Users can view their notifications"
on public.notification
for select
to authenticated
using (
  user_id = public.current_profile_id()
);

-- 3. UPDATE: Users can update their own notifications (e.g. mark as read)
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

-- 4. DELETE: Users can delete or clear their own notifications
drop policy if exists "Users can delete their notifications" on public.notification;
create policy "Users can delete their notifications"
on public.notification
for delete
to authenticated
using (
  user_id = public.current_profile_id()
);

-- 5. INSERT: Authenticated users can insert notifications (e.g. assign assessment, submit response, cancel assignment)
drop policy if exists "Authenticated users can insert notifications" on public.notification;
create policy "Authenticated users can insert notifications"
on public.notification
for insert
to authenticated
with check (
  auth.uid() is not null
);

-- 6. RPC Function: send_in_app_notification
-- Scoped PostgreSQL SECURITY DEFINER function to dispatch in-app notifications
-- without requiring wide-open privileges or bypassing RLS.
create or replace function public.send_in_app_notification(
  p_user_id uuid,
  p_title text,
  p_message text,
  p_notification_type text default 'GENERAL',
  p_link text default null
)
returns bigint
language plpgsql
security definer
set search_path = public
as $$
declare
  v_notification_id bigint;
begin
  -- Validate caller authentication
  if auth.uid() is null then
    raise exception 'Authentication required to send notifications.';
  end if;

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
    p_user_id,
    p_title,
    p_message,
    p_notification_type,
    p_link,
    false,
    now(),
    now()
  )
  returning id into v_notification_id;

  return v_notification_id;
end;
$$;

-- Grant execution permission to authenticated users
grant execute on function public.send_in_app_notification(uuid, text, text, text, text) to authenticated;
