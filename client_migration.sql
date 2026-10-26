-- ==============================================================================
-- PsycheSync - Client Management Module & RLS Policies Migration
-- Scope: Row Level Security (RLS) policies for client_profile and user_profile,
--        role helper functions, indexes, and walk-in client support.
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. HELPER FUNCTIONS: Profile ID and Role Resolution
-- Resolves the current user's profile ID and system role safely.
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

-- ------------------------------------------------------------------------------
-- 2. INDEXES FOR PERFORMANCE
-- ------------------------------------------------------------------------------
create index if not exists idx_client_profile_client_id 
  on public.client_profile(client_id);

create index if not exists idx_user_profile_role 
  on public.user_profile(role);

create index if not exists idx_user_profile_user_id 
  on public.user_profile(user_id);

-- ------------------------------------------------------------------------------
-- 3. ROW LEVEL SECURITY (RLS) FOR client_profile
-- ------------------------------------------------------------------------------
alter table public.client_profile enable row level security;

-- 3.1. SELECT Policies
drop policy if exists "Clients can view their own profile" on public.client_profile;
create policy "Clients can view their own profile"
on public.client_profile
for select
to authenticated
using (
  client_id = public.current_profile_id()
);

drop policy if exists "Clinicians and Admins can view client profiles" on public.client_profile;
create policy "Clinicians and Admins can view client profiles"
on public.client_profile
for select
to authenticated
using (
  public.current_user_role() in ('PRACTITIONER', 'ADMIN')
);

-- 3.2. INSERT Policies
drop policy if exists "Clients can insert their own profile" on public.client_profile;
create policy "Clients can insert their own profile"
on public.client_profile
for insert
to authenticated
with check (
  client_id = public.current_profile_id()
);

drop policy if exists "Clinicians and Admins can insert client profiles" on public.client_profile;
create policy "Clinicians and Admins can insert client profiles"
on public.client_profile
for insert
to authenticated
with check (
  public.current_user_role() in ('PRACTITIONER', 'ADMIN')
);

-- 3.3. UPDATE Policies
drop policy if exists "Clients can update their own profile" on public.client_profile;
create policy "Clients can update their own profile"
on public.client_profile
for update
to authenticated
using (
  client_id = public.current_profile_id()
)
with check (
  client_id = public.current_profile_id()
);

drop policy if exists "Clinicians and Admins can update client profiles" on public.client_profile;
create policy "Clinicians and Admins can update client profiles"
on public.client_profile
for update
to authenticated
using (
  public.current_user_role() in ('PRACTITIONER', 'ADMIN')
)
with check (
  public.current_user_role() in ('PRACTITIONER', 'ADMIN')
);

-- 3.4. DELETE Policies
drop policy if exists "Admins can delete client profiles" on public.client_profile;
create policy "Admins can delete client profiles"
on public.client_profile
for delete
to authenticated
using (
  public.current_user_role() = 'ADMIN'
);

-- ------------------------------------------------------------------------------
-- 4. ROW LEVEL SECURITY (RLS) FOR user_profile (Walk-In Client Support)
-- ------------------------------------------------------------------------------
alter table public.user_profile enable row level security;

-- 4.1. Allow Practitioners and Admins to insert walk-in clients (user_id is null, role is CLIENT)
drop policy if exists "Clinicians and Admins can insert walk-in clients" on public.user_profile;
create policy "Clinicians and Admins can insert walk-in clients"
on public.user_profile
for insert
to authenticated
with check (
  public.current_user_role() in ('PRACTITIONER', 'ADMIN')
  and role = 'CLIENT'
);

-- 4.2. Allow users to insert their own profile upon auth signup
drop policy if exists "Users can insert their own profile" on public.user_profile;
create policy "Users can insert their own profile"
on public.user_profile
for insert
to authenticated
with check (
  user_id = auth.uid()
);

-- 4.3. SELECT policies for user_profile
drop policy if exists "Authenticated users can view user profiles" on public.user_profile;
create policy "Authenticated users can view user profiles"
on public.user_profile
for select
to authenticated
using (true);

-- 4.4. UPDATE policies for user_profile
drop policy if exists "Users can update their own profile" on public.user_profile;
create policy "Users can update their own profile"
on public.user_profile
for update
to authenticated
using (
  id = public.current_profile_id()
)
with check (
  id = public.current_profile_id()
);

drop policy if exists "Admins can update user profiles" on public.user_profile;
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
