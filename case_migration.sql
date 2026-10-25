-- ==============================================================================
-- PsycheSync - Clinical Case Management Module Migration
-- Scope: "case" table constraint fixes, "clinical_notes" constraints, indexes,
--        automated case assignment trigger on appointment booking, and RLS policies.
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. FIX "case" TABLE CONSTRAINTS
-- Ensure closed_date is nullable so ongoing OPEN cases do not require dummy dates.
-- ------------------------------------------------------------------------------
alter table public."case" 
  alter column closed_date drop not null;

-- Ensure default timestamps if not already present
alter table public."case"
  alter column created_at set default now(),
  alter column updated_at set default now();

-- ------------------------------------------------------------------------------
-- 2. FIX "clinical_notes" TABLE CONSTRAINTS
-- Ensure 1-to-1 relationship between appointment and primary clinical SOAP note.
-- ------------------------------------------------------------------------------
do $$
begin
  if not exists (
    select 1 from pg_constraint 
    where conname = 'clinical_notes_appointment_id_key'
  ) then
    alter table public.clinical_notes 
      add constraint clinical_notes_appointment_id_key unique (appointment_id);
  end if;
end $$;

alter table public.clinical_notes
  alter column is_locked set default false,
  alter column created_at set default now(),
  alter column updated_at set default now();

-- ------------------------------------------------------------------------------
-- 3. INDEXES FOR PERFORMANCE
-- Optimize case listing, lookups by client/practitioner, and session notes queries.
-- ------------------------------------------------------------------------------
create index if not exists idx_case_client_practitioner 
  on public."case"(client_id, practitioner_id);

create index if not exists idx_case_status 
  on public."case"(case_status);

create index if not exists idx_case_opened_date 
  on public."case"(opened_date desc);

create index if not exists idx_appointment_case_id 
  on public.appointment(case_id);

create index if not exists idx_clinical_notes_appointment 
  on public.clinical_notes(appointment_id);

create index if not exists idx_clinical_notes_practitioner 
  on public.clinical_notes(practitioner_id);

-- ------------------------------------------------------------------------------
-- 4. FUNCTION & TRIGGER: Auto-create or Assign Case on Appointment Insertion
-- When an appointment is booked without a case_id:
--   - If the client has an active OPEN case with that practitioner, link to it.
--   - If no active OPEN case exists, automatically create a new OPEN case and link it.
-- ------------------------------------------------------------------------------
create or replace function public.fn_auto_create_or_assign_case_on_appointment()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_open_case_id uuid;
  v_client_name text;
begin
  -- Only execute if appointment does not already have an assigned case_id
  if new.case_id is null and new.client_id is not null and new.practitioner_id is not null then
    -- Check for the latest open case between this client and practitioner
    select id into v_open_case_id
    from public."case"
    where client_id = new.client_id 
      and practitioner_id = new.practitioner_id
      and case_status = 'OPEN'
    order by opened_date desc, created_at desc
    limit 1;

    if v_open_case_id is not null then
      -- Link existing latest open case
      new.case_id := v_open_case_id;
    else
      -- Fetch client name for a friendly default title
      select coalesce(trim(concat(first_name, ' ', last_name)), 'Client')
      into v_client_name
      from public.user_profile
      where id = new.client_id;

      -- Automatically create a new initial case
      insert into public."case" (
        client_id,
        practitioner_id,
        case_title,
        case_description,
        case_status,
        opened_date,
        closed_date,
        created_at,
        updated_at
      ) values (
        new.client_id,
        new.practitioner_id,
        'Initial Counselling Case - ' || v_client_name,
        'Episode of care automatically established from initial appointment booking.',
        'OPEN',
        coalesce(new.appointment_date, current_date),
        null,
        now(),
        now()
      )
      returning id into v_open_case_id;

      -- Assign newly generated case to the appointment
      new.case_id := v_open_case_id;
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_auto_case_on_appointment on public.appointment;
create trigger trg_auto_case_on_appointment
before insert on public.appointment
for each row
execute function public.fn_auto_create_or_assign_case_on_appointment();

-- ------------------------------------------------------------------------------
-- 5. ROW LEVEL SECURITY (RLS) POLICIES
-- Strict clinical confidentiality:
--   - Practitioners can read and write cases and notes for their clients.
--   - Admins can read and audit cases and notes.
--   - Clients have NO access to clinical_notes and NO access to cases.
-- ------------------------------------------------------------------------------

-- Enable RLS
alter table public."case" enable row level security;
alter table public.clinical_notes enable row level security;

-- Policies for public."case"
drop policy if exists "Practitioners can manage their cases" on public."case";
create policy "Practitioners can manage their cases"
on public."case"
for all
to authenticated
using (
  practitioner_id = public.current_profile_id()
  or exists (
    select 1 from public.user_profile up 
    where up.id = public.current_profile_id() and up.role = 'ADMIN'
  )
)
with check (
  practitioner_id = public.current_profile_id()
  or exists (
    select 1 from public.user_profile up 
    where up.id = public.current_profile_id() and up.role = 'ADMIN'
  )
);

-- Policies for public.clinical_notes
drop policy if exists "Practitioners can manage their clinical notes" on public.clinical_notes;
create policy "Practitioners can manage their clinical notes"
on public.clinical_notes
for all
to authenticated
using (
  practitioner_id = public.current_profile_id()
  or exists (
    select 1 from public.user_profile up 
    where up.id = public.current_profile_id() and up.role = 'ADMIN'
  )
)
with check (
  practitioner_id = public.current_profile_id()
  or exists (
    select 1 from public.user_profile up 
    where up.id = public.current_profile_id() and up.role = 'ADMIN'
  )
);
