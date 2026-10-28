-- ==============================================================================
-- PsycheSync - Enforce NOT NULL on user_profile (Name, Email, Phone Number)
-- & Updated handle_new_user Trigger Function
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. Sanitize any legacy records with null/empty email or phone_number
-- ------------------------------------------------------------------------------
update public.user_profile
set email = lower(concat('client_', replace(id::text, '-', ''), '@psychesync.clinic'))
where email is null or trim(email) = '';

update public.user_profile
set phone_number = '+60100000000'
where phone_number is null or trim(phone_number) = '';

update public.user_profile
set email = lower(trim(email));

-- ------------------------------------------------------------------------------
-- 2. Alter user_profile columns to NOT NULL
-- ------------------------------------------------------------------------------
alter table public.user_profile
  alter column first_name set not null,
  alter column last_name set not null,
  alter column email set not null,
  alter column phone_number set not null;

-- Ensure indexes exist
create index if not exists idx_user_profile_role on public.user_profile using btree (role);
create index if not exists idx_user_profile_user_id on public.user_profile using btree (user_id);
create index if not exists idx_user_profile_email on public.user_profile using btree (email);
create index if not exists idx_user_profile_phone on public.user_profile using btree (phone_number);

-- ------------------------------------------------------------------------------
-- 3. Updated handle_new_user() Trigger Function
-- ------------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  existing_record_id uuid;
  v_phone text;
  v_first_name text;
  v_last_name text;
begin

  -- Extract and sanitize inputs from raw_user_meta_data and auth user
  v_phone := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'phone_number'), ''),
    nullif(trim(new.phone), ''),
    '+60100000000'
  );

  v_first_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'first_name'), ''),
    'Client'
  );

  v_last_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'last_name'), ''),
    'User'
  );

  -- Check if a walk-in profile with this email already exists
  select id
  into existing_record_id
  from public.user_profile
  where email = lower(trim(new.email))
    and user_id is null
  limit 1;

  if existing_record_id is not null then

    -- Link the existing walk-in profile to the new Auth user and update details
    update public.user_profile
    set
      user_id = new.id,
      first_name = coalesce(
        nullif(trim(new.raw_user_meta_data ->> 'first_name'), ''),
        first_name
      ),
      middle_name = coalesce(
        nullif(trim(new.raw_user_meta_data ->> 'middle_name'), ''),
        middle_name
      ),
      last_name = coalesce(
        nullif(trim(new.raw_user_meta_data ->> 'last_name'), ''),
        last_name
      ),
      phone_number = coalesce(
        nullif(trim(new.raw_user_meta_data ->> 'phone_number'), ''),
        nullif(trim(new.phone), ''),
        phone_number
      ),
      image = coalesce(
        nullif(trim(new.raw_user_meta_data ->> 'avatar_url'), ''),
        nullif(trim(new.raw_user_meta_data ->> 'picture'), ''),
        nullif(trim(new.raw_user_meta_data ->> 'image'), ''),
        image
      ),
      updated_at = now()
    where id = existing_record_id;

  else

    -- Fresh registration
    insert into public.user_profile (
      user_id,
      email,
      first_name,
      middle_name,
      last_name,
      phone_number,
      image,
      created_at,
      updated_at
    )
    values (
      new.id,
      lower(trim(new.email)),
      v_first_name,
      nullif(trim(new.raw_user_meta_data ->> 'middle_name'), ''),
      v_last_name,
      v_phone,
      coalesce(
        nullif(trim(new.raw_user_meta_data ->> 'avatar_url'), ''),
        nullif(trim(new.raw_user_meta_data ->> 'picture'), ''),
        nullif(trim(new.raw_user_meta_data ->> 'image'), '')
      ),
      now(),
      now()
    );

  end if;

  return new;

end;
$$;

-- Ensure trigger is bound to auth.users
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
