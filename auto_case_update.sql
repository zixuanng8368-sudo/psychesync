-- ==============================================================================
-- PsycheSync - Auto Case Creation Trigger Update
-- Purpose:
--   1. Automatically create a 'General Consultation' case upon client initial booking.
--   2. Explicitly label the case description as [System Generated] for clinical clarity.
--   3. Strictly adheres to public."case" constraints:
--      (client_id, practitioner_id, case_title, case_description, case_status, opened_date).
-- ==============================================================================

create or replace function public.fn_auto_create_or_assign_case_on_appointment()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_open_case_id uuid;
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
      -- Automatically create a new standardized case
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
        'General Consultation',
        '[System Generated] Case automatically created from client initial booking. Attending practitioner may update clinical title and description.',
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

-- Re-create trigger on public.appointment
drop trigger if exists trg_auto_case_on_appointment on public.appointment;
create trigger trg_auto_case_on_appointment
before insert on public.appointment
for each row
execute function public.fn_auto_create_or_assign_case_on_appointment();
