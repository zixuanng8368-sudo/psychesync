-- ==============================================================================
-- PsycheSync - Client Management Module & Strict RLS Policies Migration
-- Purpose:
--   1. Restrict client_profile CRUD strictly to PRACTITIONER and ADMIN roles.
--   2. Clients (CLIENT role) CANNOT view, insert, update, or delete client_profile.
--   3. Enable Practitioners and Admins to register walk-in clients (user_id IS NULL)
--      directly through Row-Level Security (no service-role or admin privilege bypass).
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. HELPER FUNCTIONS: Profile ID and Role Resolution (Security Definer)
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

grant execute on function public.current_profile_id() to authenticated, anon;

create or replace function public.current_user_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.user_profile where user_id = auth.uid() limit 1;
$$;

grant execute on function public.current_user_role() to authenticated, anon;

-- Helper to verify if current authenticated user is clinical staff or admin
create or replace function public.is_clinical_staff()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.user_profile
    where user_id = auth.uid()
      and role in ('PRACTITIONER', 'ADMIN')
  );
$$;

grant execute on function public.is_clinical_staff() to authenticated, anon;

-- ------------------------------------------------------------------------------
-- 2. PERFORMANCE INDEXES
-- ------------------------------------------------------------------------------
create index if not exists idx_client_profile_client_id 
  on public.client_profile(client_id);

create index if not exists idx_user_profile_role 
  on public.user_profile(role);

create index if not exists idx_user_profile_user_id 
  on public.user_profile(user_id);

-- ------------------------------------------------------------------------------
-- 3. ROW LEVEL SECURITY (RLS) FOR client_profile
-- STRICT PRIVACY WALL:
--   - Practitioners and Admins: Full CRUD (Select, Insert, Update, Delete)
--   - Clients: ZERO ACCESS (Clients cannot view or mutate client_profile)
-- ------------------------------------------------------------------------------
alter table public.client_profile enable row level security;

-- Clean up any existing / legacy policies on client_profile
drop policy if exists "Clients can view their own profile" on public.client_profile;
drop policy if exists "Clients can insert their own profile" on public.client_profile;
drop policy if exists "Clients can update their own profile" on public.client_profile;
drop policy if exists "Clients can delete their own profile" on public.client_profile;
drop policy if exists "Allow clients to view their own profile" on public.client_profile;
drop policy if exists "Allow clients to update their own profile" on public.client_profile;
drop policy if exists "Clinicians and Admins can view client profiles" on public.client_profile;
drop policy if exists "Clinicians and Admins can insert client profiles" on public.client_profile;
drop policy if exists "Clinicians and Admins can update client profiles" on public.client_profile;
drop policy if exists "Admins can delete client profiles" on public.client_profile;
drop policy if exists "Staff can view client profiles" on public.client_profile;
drop policy if exists "Staff can insert client profiles" on public.client_profile;
drop policy if exists "Staff can update client profiles" on public.client_profile;
drop policy if exists "Staff can delete client profiles" on public.client_profile;

-- 3.1. SELECT: Only Practitioners and Admins
create policy "Staff can view client profiles"
on public.client_profile
for select
to authenticated
using (
  public.is_clinical_staff()
);

-- 3.2. INSERT: Only Practitioners and Admins
create policy "Staff can insert client profiles"
on public.client_profile
for insert
to authenticated
with check (
  public.is_clinical_staff()
);

-- 3.3. UPDATE: Only Practitioners and Admins
create policy "Staff can update client profiles"
on public.client_profile
for update
to authenticated
using (
  public.is_clinical_staff()
)
with check (
  public.is_clinical_staff()
);

-- 3.4. DELETE: Only Practitioners and Admins
create policy "Staff can delete client profiles"
on public.client_profile
for delete
to authenticated
using (
  public.is_clinical_staff()
);

-- ------------------------------------------------------------------------------
-- 4. ROW LEVEL SECURITY (RLS) FOR user_profile (Walk-In Client & Profile Management)
-- ------------------------------------------------------------------------------
alter table public.user_profile enable row level security;

-- 4.1. Clean up potential duplicate policies
drop policy if exists "Clinicians and Admins can insert walk-in clients" on public.user_profile;
drop policy if exists "Staff can insert walk-in clients" on public.user_profile;
drop policy if exists "Users can insert their own profile" on public.user_profile;
drop policy if exists "Authenticated users can view user profiles" on public.user_profile;
drop policy if exists "Users can update their own profile" on public.user_profile;
drop policy if exists "Staff can update client user profiles" on public.user_profile;
drop policy if exists "Admins can update user profiles" on public.user_profile;

-- 4.2. INSERT Policies
-- Allow Practitioners and Admins to register walk-in clients (role = 'CLIENT')
create policy "Staff can insert walk-in clients"
on public.user_profile
for insert
to authenticated
with check (
  public.is_clinical_staff()
  and role = 'CLIENT'
);

-- Allow new users to insert their own profile during initial signup
create policy "Users can insert their own profile"
on public.user_profile
for insert
to authenticated
with check (
  user_id = auth.uid()
);

-- 4.3. SELECT Policy
-- Authenticated users can view user profiles (needed for displays, appointments, directory)
create policy "Authenticated users can view user profiles"
on public.user_profile
for select
to authenticated
using (true);

-- 4.4. UPDATE Policies
-- Users can update their own basic profile (first_name, middle_name, last_name, image)
create policy "Users can update their own profile"
on public.user_profile
for update
to authenticated
using (
  user_id = auth.uid()
)
with check (
  user_id = auth.uid()
);

-- Staff can update client profile records in user_profile
create policy "Staff can update client user profiles"
on public.user_profile
for update
to authenticated
using (
  public.is_clinical_staff()
  and role = 'CLIENT'
)
with check (
  public.is_clinical_staff()
  and role = 'CLIENT'
);

-- Admins can update any user profile
create policy "Admins can update user profiles"
on public.user_profile
for update
to authenticated
using (
  public.current_user_role() = 'ADMIN'
)
with check (
  public.current_user_role() = 'ADMIN'
);
