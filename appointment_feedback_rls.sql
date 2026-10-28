-- ==============================================================================
-- PsycheSync: Appointment Feedback Row Level Security (RLS) Migration
-- File: appointment_feedback_rls.sql
-- Instructions: Run this script in the Supabase Dashboard -> SQL Editor
-- ==============================================================================

-- 1. Helper function: Current User Profile ID
-- Resolves public.user_profile(id) for the currently authenticated auth.uid()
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

-- 2. Ensure RLS is enabled on public.appointment_feedback
alter table public.appointment_feedback enable row level security;

-- 3. Performance & Uniqueness Indexes
create index if not exists idx_appointment_feedback_appointment_id 
  on public.appointment_feedback(appointment_id);

create index if not exists idx_appointment_feedback_client_id 
  on public.appointment_feedback(client_id);

create index if not exists idx_appointment_feedback_practitioner_id 
  on public.appointment_feedback(practitioner_id);

create unique index if not exists idx_appointment_feedback_unique_appointment 
  on public.appointment_feedback(appointment_id);

-- 4. SELECT Policy:
-- - Clients can view feedback they authored
-- - Practitioners can view feedback received for their consultations
-- - Clinic Admins can view all feedback
drop policy if exists "Clients, practitioners, and admins can view feedback" on public.appointment_feedback;
create policy "Clients, practitioners, and admins can view feedback"
on public.appointment_feedback
for select
to authenticated
using (
  client_id = public.current_profile_id()
  or practitioner_id = public.current_profile_id()
  or exists (
    select 1 from public.user_profile
    where id = public.current_profile_id()
      and role = 'ADMIN'
  )
);

-- 5. INSERT Policy:
-- - Clients can submit feedback where:
--   a) client_id matches their own user profile ID
--   b) the appointment belongs to them and is COMPLETED
drop policy if exists "Clients can submit feedback for completed appointments" on public.appointment_feedback;
create policy "Clients can submit feedback for completed appointments"
on public.appointment_feedback
for insert
to authenticated
with check (
  client_id = public.current_profile_id()
  and exists (
    select 1 from public.appointment a
    where a.id = appointment_id
      and a.client_id = public.current_profile_id()
      and a.appointment_status = 'COMPLETED'
  )
);

-- 6. UPDATE Policy:
-- - Clients can update their own feedback
drop policy if exists "Clients can update their own feedback" on public.appointment_feedback;
create policy "Clients can update their own feedback"
on public.appointment_feedback
for update
to authenticated
using (
  client_id = public.current_profile_id()
)
with check (
  client_id = public.current_profile_id()
);

-- 7. DELETE Policy:
-- - Clients and Clinic Admins can delete feedback
drop policy if exists "Clients and admins can delete feedback" on public.appointment_feedback;
create policy "Clients and admins can delete feedback"
on public.appointment_feedback
for delete
to authenticated
using (
  client_id = public.current_profile_id()
  or exists (
    select 1 from public.user_profile
    where id = public.current_profile_id()
      and role = 'ADMIN'
  )
);
