-- ==============================================================================
-- PsycheSync - Clinical Assessment & Scoring Module Migration
-- Scope: 5 assessment tables, indexes, RLS policies, automated notifications,
--        and pre-seeded clinical instruments (PHQ-9, DASS-21, GAD-7).
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. TABLE: assessment_template
-- ------------------------------------------------------------------------------
create table if not exists public.assessment_template (
  id uuid primary key default gen_random_uuid(),
  practitioner_id uuid null references public.user_profile(id) on delete set null,
  title text not null,
  description text null,
  instructions text null,
  category text not null default 'GENERAL', -- DEPRESSION, ANXIETY, STRESS, INTAKE, GENERAL, CUSTOM
  is_system boolean not null default false,
  estimated_minutes integer not null default 5,
  calculation_type text not null default 'TOTAL_SUM', -- TOTAL_SUM, SUBSCALE_ONLY, CUSTOM_FORMULA, AVERAGE_SCORE
  formula text null, -- e.g. "(cat1 + cat2 + cat3) / 2"
  categories jsonb not null default '[]'::jsonb, -- Array of { id, name, aggregation, multiplier, ranges: [...] }
  global_ranges jsonb not null default '[]'::jsonb, -- Array of { min, max, label, severity, description }
  status text not null default 'ACTIVE', -- ACTIVE, DRAFT, ARCHIVED
  created_at timestamp with time zone not null default now(),
  updated_at timestamp with time zone not null default now()
);

-- ------------------------------------------------------------------------------
-- 2. TABLE: assessment_question
-- ------------------------------------------------------------------------------
create table if not exists public.assessment_question (
  id uuid primary key default gen_random_uuid(),
  template_id uuid not null references public.assessment_template(id) on delete cascade,
  question_order integer not null,
  prompt text not null,
  description text null,
  question_type text not null default 'LIKERT', -- LIKERT, SINGLE_CHOICE, MULTIPLE_CHOICE, TEXT, BOOLEAN
  subscale_id text null, -- e.g. 'cat1', 'cat2', 'depression', 'anxiety', 'stress'
  is_required boolean not null default true,
  options jsonb not null default '[]'::jsonb, -- Array of { label: string, score: number, flag_critical?: boolean }
  critical_alert_threshold numeric null, -- score >= threshold flags critical item for clinician evaluation
  created_at timestamp with time zone not null default now(),
  updated_at timestamp with time zone not null default now()
);

-- ------------------------------------------------------------------------------
-- 3. TABLE: assessment_assignment
-- ------------------------------------------------------------------------------
create table if not exists public.assessment_assignment (
  id uuid primary key default gen_random_uuid(),
  template_id uuid not null references public.assessment_template(id) on delete restrict,
  practitioner_id uuid not null references public.user_profile(id) on delete cascade,
  client_id uuid not null references public.user_profile(id) on delete cascade,
  case_id uuid null references public."case"(id) on delete set null,
  appointment_id uuid null references public.appointment(id) on delete set null,
  status text not null default 'ASSIGNED', -- ASSIGNED, IN_PROGRESS, SUBMITTED, REVIEWED, EXPIRED
  due_date timestamp with time zone null,
  practitioner_notes text null,
  assigned_at timestamp with time zone not null default now(),
  started_at timestamp with time zone null,
  completed_at timestamp with time zone null,
  created_at timestamp with time zone not null default now(),
  updated_at timestamp with time zone not null default now()
);

-- ------------------------------------------------------------------------------
-- 4. TABLE: assessment_response
-- ------------------------------------------------------------------------------
create table if not exists public.assessment_response (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null unique references public.assessment_assignment(id) on delete cascade,
  total_score numeric not null default 0,
  category_scores jsonb not null default '{}'::jsonb,
  severity_level text not null default 'NORMAL', -- NORMAL, MINIMAL, MILD, MODERATE, SEVERE, EXTREMELY_SEVERE
  interpretation_summary text null,
  has_critical_flag boolean not null default false,
  critical_flags_detail jsonb not null default '[]'::jsonb,
  share_with_client boolean not null default false, -- Clinician control toggle to share results
  practitioner_feedback text null,
  reviewed_at timestamp with time zone null,
  reviewed_by uuid null references public.user_profile(id) on delete set null,
  submitted_at timestamp with time zone not null default now(),
  created_at timestamp with time zone not null default now(),
  updated_at timestamp with time zone not null default now()
);

-- ------------------------------------------------------------------------------
-- 5. TABLE: assessment_response_item
-- ------------------------------------------------------------------------------
create table if not exists public.assessment_response_item (
  id uuid primary key default gen_random_uuid(),
  response_id uuid not null references public.assessment_response(id) on delete cascade,
  question_id uuid not null references public.assessment_question(id) on delete restrict,
  selected_option_index integer null,
  selected_option_label text null,
  score_awarded numeric not null default 0,
  text_response text null,
  subscale_id text null,
  created_at timestamp with time zone not null default now()
);

-- ------------------------------------------------------------------------------
-- 6. INDEXES FOR HIGH-THROUGHPUT RETRIEVAL & DOSSIER ANALYTICS
-- ------------------------------------------------------------------------------
create index if not exists idx_assessment_template_practitioner 
  on public.assessment_template(practitioner_id, status);

create index if not exists idx_assessment_template_system 
  on public.assessment_template(is_system, status);

create index if not exists idx_assessment_question_template 
  on public.assessment_question(template_id, question_order);

create index if not exists idx_assessment_assignment_client 
  on public.assessment_assignment(client_id, status, assigned_at desc);

create index if not exists idx_assessment_assignment_practitioner 
  on public.assessment_assignment(practitioner_id, status, assigned_at desc);

create index if not exists idx_assessment_assignment_case 
  on public.assessment_assignment(case_id);

create index if not exists idx_assessment_assignment_appt 
  on public.assessment_assignment(appointment_id);

create index if not exists idx_assessment_response_assignment 
  on public.assessment_response(assignment_id);

create index if not exists idx_assessment_response_critical 
  on public.assessment_response(has_critical_flag) 
  where has_critical_flag = true;

create index if not exists idx_assessment_resp_item_response 
  on public.assessment_response_item(response_id);

create index if not exists idx_assessment_resp_item_question 
  on public.assessment_response_item(question_id);

-- ------------------------------------------------------------------------------
-- 7. AUTOMATED TIMESTAMP UPDATE TRIGGER
-- ------------------------------------------------------------------------------
create or replace function public.fn_assessment_set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_assessment_template_updated_at on public.assessment_template;
create trigger trg_assessment_template_updated_at
  before update on public.assessment_template
  for each row execute function public.fn_assessment_set_updated_at();

drop trigger if exists trg_assessment_question_updated_at on public.assessment_question;
create trigger trg_assessment_question_updated_at
  before update on public.assessment_question
  for each row execute function public.fn_assessment_set_updated_at();

drop trigger if exists trg_assessment_assignment_updated_at on public.assessment_assignment;
create trigger trg_assessment_assignment_updated_at
  before update on public.assessment_assignment
  for each row execute function public.fn_assessment_set_updated_at();

drop trigger if exists trg_assessment_response_updated_at on public.assessment_response;
create trigger trg_assessment_response_updated_at
  before update on public.assessment_response
  for each row execute function public.fn_assessment_set_updated_at();

-- ------------------------------------------------------------------------------
-- 8. IN-APP NOTIFICATION TRIGGERS
-- ------------------------------------------------------------------------------

-- Ensure link column exists on notification table if it exists
do $$
begin
  if exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'notification') then
    alter table public.notification add column if not exists link text null;
  end if;
end;
$$;

-- Trigger on submission: Notify attending practitioner (Fail-safe)
create or replace function public.fn_notify_on_assessment_submission()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_assignment record;
  v_client_name text;
  v_has_link boolean;
begin
  select a.practitioner_id, a.client_id, t.title into v_assignment
  from public.assessment_assignment a
  join public.assessment_template t on t.id = a.template_id
  where a.id = new.assignment_id;

  if v_assignment.practitioner_id is not null then
    begin
      select coalesce(first_name || ' ' || last_name, 'Client') into v_client_name
      from public.user_profile
      where id = v_assignment.client_id;

      select exists (
        select 1 from information_schema.columns 
        where table_schema = 'public' and table_name = 'notification' and column_name = 'link'
      ) into v_has_link;

      if v_has_link then
        execute 'insert into public.notification (user_id, title, message, notification_type, link, is_read, created_at, updated_at) values ($1, $2, $3, $4, $5, $6, now(), now())'
        using v_assignment.practitioner_id,
              'Assessment Completed',
              v_client_name || ' has submitted the ' || coalesce(v_assignment.title, 'clinical') || ' assessment.',
              'ASSESSMENT',
              '/dashboard/assessments/submissions/' || new.id,
              false;
      else
        insert into public.notification (
          user_id,
          title,
          message,
          notification_type,
          is_read,
          created_at,
          updated_at
        ) values (
          v_assignment.practitioner_id,
          'Assessment Completed',
          v_client_name || ' has submitted the ' || coalesce(v_assignment.title, 'clinical') || ' assessment.',
          'ASSESSMENT',
          false,
          now(),
          now()
        );
      end if;
    exception when others then
      -- Fail-safe: do not block response saving if notification encounters an error
      raise notice 'Assessment submission notification failed: %', sqlerrm;
    end;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_assessment_response_notify on public.assessment_response;
create trigger trg_assessment_response_notify
  after insert on public.assessment_response
  for each row execute function public.fn_notify_on_assessment_submission();

-- Trigger on assignment: Notify client that an assessment has been assigned (Fail-safe)
create or replace function public.fn_notify_on_assessment_assignment()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_template_title text;
  v_practitioner_name text;
  v_has_link boolean;
begin
  begin
    select title into v_template_title
    from public.assessment_template
    where id = new.template_id;

    select coalesce(first_name || ' ' || last_name, 'Your practitioner') into v_practitioner_name
    from public.user_profile
    where id = new.practitioner_id;

    select exists (
      select 1 from information_schema.columns 
      where table_schema = 'public' and table_name = 'notification' and column_name = 'link'
    ) into v_has_link;

    if v_has_link then
      execute 'insert into public.notification (user_id, title, message, notification_type, link, is_read, created_at, updated_at) values ($1, $2, $3, $4, $5, $6, now(), now())'
      using new.client_id,
            'New Assessment Assigned',
            v_practitioner_name || ' has assigned you the ' || coalesce(v_template_title, 'clinical') || ' assessment.',
            'ASSESSMENT',
            '/portal/assessments/' || new.id || '/take',
            false;
    else
      insert into public.notification (
        user_id,
        title,
        message,
        notification_type,
        is_read,
        created_at,
        updated_at
      ) values (
        new.client_id,
        'New Assessment Assigned',
        v_practitioner_name || ' has assigned you the ' || coalesce(v_template_title, 'clinical') || ' assessment.',
        'ASSESSMENT',
        false,
        now(),
        now()
      );
    end if;
  exception when others then
    -- Fail-safe: do not block assignment if notification encounters an error
    raise notice 'Assessment assignment notification failed: %', sqlerrm;
  end;

  return new;
end;
$$;

drop trigger if exists trg_assessment_assignment_notify on public.assessment_assignment;
create trigger trg_assessment_assignment_notify
  after insert on public.assessment_assignment
  for each row execute function public.fn_notify_on_assessment_assignment();

-- ------------------------------------------------------------------------------
-- 9. ROW LEVEL SECURITY (RLS) POLICIES
-- ------------------------------------------------------------------------------
alter table public.assessment_template enable row level security;
alter table public.assessment_question enable row level security;
alter table public.assessment_assignment enable row level security;
alter table public.assessment_response enable row level security;
alter table public.assessment_response_item enable row level security;

-- Templates: System templates are readable by all authenticated users.
-- Practitioners can manage their own templates.
drop policy if exists "Templates are viewable by authenticated users" on public.assessment_template;
create policy "Templates are viewable by authenticated users"
  on public.assessment_template for select
  to authenticated
  using (
    is_system = true 
    or practitioner_id = public.current_profile_id()
    or exists (
      select 1 from public.assessment_assignment
      where template_id = public.assessment_template.id
        and client_id = public.current_profile_id()
    )
  );

drop policy if exists "Practitioners can insert own templates" on public.assessment_template;
create policy "Practitioners can insert own templates"
  on public.assessment_template for insert
  to authenticated
  with check (
    practitioner_id = public.current_profile_id()
    or public.current_user_role() = 'ADMIN'
  );

drop policy if exists "Practitioners can update own templates" on public.assessment_template;
create policy "Practitioners can update own templates"
  on public.assessment_template for update
  to authenticated
  using (
    (practitioner_id = public.current_profile_id() and not is_system)
    or public.current_user_role() = 'ADMIN'
  );

drop policy if exists "Practitioners can delete own non-system templates" on public.assessment_template;
create policy "Practitioners can delete own non-system templates"
  on public.assessment_template for delete
  to authenticated
  using (
    (practitioner_id = public.current_profile_id() and not is_system)
    or public.current_user_role() = 'ADMIN'
  );

-- Questions: Readable if parent template is readable
drop policy if exists "Questions are viewable by authenticated users" on public.assessment_question;
create policy "Questions are viewable by authenticated users"
  on public.assessment_question for select
  to authenticated
  using (
    exists (
      select 1 from public.assessment_template t
      where t.id = public.assessment_question.template_id
        and (
          t.is_system = true 
          or t.practitioner_id = public.current_profile_id()
          or exists (
            select 1 from public.assessment_assignment a
            where a.template_id = t.id and a.client_id = public.current_profile_id()
          )
        )
    )
  );

drop policy if exists "Practitioners can insert questions to own templates" on public.assessment_question;
create policy "Practitioners can insert questions to own templates"
  on public.assessment_question for insert
  to authenticated
  with check (
    exists (
      select 1 from public.assessment_template t
      where t.id = template_id
        and (t.practitioner_id = public.current_profile_id() or public.current_user_role() = 'ADMIN')
    )
  );

drop policy if exists "Practitioners can update questions of own templates" on public.assessment_question;
create policy "Practitioners can update questions of own templates"
  on public.assessment_question for update
  to authenticated
  using (
    exists (
      select 1 from public.assessment_template t
      where t.id = public.assessment_question.template_id
        and (t.practitioner_id = public.current_profile_id() or public.current_user_role() = 'ADMIN')
    )
  );

drop policy if exists "Practitioners can delete questions of own templates" on public.assessment_question;
create policy "Practitioners can delete questions of own templates"
  on public.assessment_question for delete
  to authenticated
  using (
    exists (
      select 1 from public.assessment_template t
      where t.id = public.assessment_question.template_id
        and (t.practitioner_id = public.current_profile_id() or public.current_user_role() = 'ADMIN')
    )
  );

-- Assignments:
drop policy if exists "Practitioners and Clients can view their assignments" on public.assessment_assignment;
create policy "Practitioners and Clients can view their assignments"
  on public.assessment_assignment for select
  to authenticated
  using (
    practitioner_id = public.current_profile_id()
    or client_id = public.current_profile_id()
    or public.current_user_role() = 'ADMIN'
  );

drop policy if exists "Practitioners can create assignments" on public.assessment_assignment;
create policy "Practitioners can create assignments"
  on public.assessment_assignment for insert
  to authenticated
  with check (
    practitioner_id = public.current_profile_id()
    and (
      exists (
        select 1 from public.case c
        where c.client_id = public.assessment_assignment.client_id
          and c.practitioner_id = public.current_profile_id()
      )
      or exists (
        select 1 from public.appointment a
        where a.client_id = public.assessment_assignment.client_id
          and a.practitioner_id = public.current_profile_id()
      )
    )
  );

drop policy if exists "Users can update their relevant assignments" on public.assessment_assignment;
create policy "Users can update their relevant assignments"
  on public.assessment_assignment for update
  to authenticated
  using (
    practitioner_id = public.current_profile_id()
    or client_id = public.current_profile_id()
    or public.current_user_role() = 'ADMIN'
  );

-- Responses:
drop policy if exists "Users can view authorized responses" on public.assessment_response;
create policy "Users can view authorized responses"
  on public.assessment_response for select
  to authenticated
  using (
    exists (
      select 1 from public.assessment_assignment a
      where a.id = public.assessment_response.assignment_id
        and (
          a.practitioner_id = public.current_profile_id()
          or a.client_id = public.current_profile_id()
          or public.current_user_role() = 'ADMIN'
        )
    )
  );

drop policy if exists "Clients can submit responses" on public.assessment_response;
create policy "Clients can submit responses"
  on public.assessment_response for insert
  to authenticated
  with check (
    exists (
      select 1 from public.assessment_assignment a
      where a.id = public.assessment_response.assignment_id
        and (a.client_id = public.current_profile_id() or public.current_user_role() = 'ADMIN')
    )
  );

drop policy if exists "Practitioners can update feedback & share status" on public.assessment_response;
create policy "Practitioners can update feedback & share status"
  on public.assessment_response for update
  to authenticated
  using (
    exists (
      select 1 from public.assessment_assignment a
      where a.id = public.assessment_response.assignment_id
        and (a.practitioner_id = public.current_profile_id() or public.current_user_role() = 'ADMIN')
    )
  );

-- Response items:
drop policy if exists "Authorized users can view response items" on public.assessment_response_item;
create policy "Authorized users can view response items"
  on public.assessment_response_item for select
  to authenticated
  using (
    exists (
      select 1 from public.assessment_response r
      join public.assessment_assignment a on a.id = r.assignment_id
      where r.id = public.assessment_response_item.response_id
        and (
          a.practitioner_id = public.current_profile_id()
          or a.client_id = public.current_profile_id()
          or public.current_user_role() = 'ADMIN'
        )
    )
  );

drop policy if exists "Clients can insert response items" on public.assessment_response_item;
create policy "Clients can insert response items"
  on public.assessment_response_item for insert
  to authenticated
  with check (
    exists (
      select 1 from public.assessment_response r
      join public.assessment_assignment a on a.id = r.assignment_id
      where r.id = public.assessment_response_item.response_id
        and (a.client_id = public.current_profile_id() or public.current_user_role() = 'ADMIN')
    )
  );

-- ------------------------------------------------------------------------------
-- 10. PRE-SEEDED CLINICAL INSTRUMENTS: PHQ-9, DASS-21, GAD-7
-- ------------------------------------------------------------------------------

-- A. PHQ-9 (Patient Health Questionnaire-9)
do $$
declare
  v_phq9_id uuid := '11111111-1111-4111-a111-111111111111'::uuid;
  v_dass21_id uuid := '22222222-2222-4222-a222-222222222222'::uuid;
  v_gad7_id uuid := '33333333-3333-4333-a333-333333333333'::uuid;
  v_phq_options jsonb;
  v_dass_options jsonb;
begin
  v_phq_options := jsonb_build_array(
    jsonb_build_object('label', 'Not at all', 'score', 0),
    jsonb_build_object('label', 'Several days', 'score', 1),
    jsonb_build_object('label', 'More than half the days', 'score', 2),
    jsonb_build_object('label', 'Nearly every day', 'score', 3)
  );

  v_dass_options := jsonb_build_array(
    jsonb_build_object('label', 'Did not apply to me at all', 'score', 0),
    jsonb_build_object('label', 'Applied to me to some degree, or some of the time', 'score', 1),
    jsonb_build_object('label', 'Applied to me to a considerable degree or a good part of time', 'score', 2),
    jsonb_build_object('label', 'Applied to me very much or most of the time', 'score', 3)
  );

  -- 1. Insert PHQ-9 Template
  insert into public.assessment_template (
    id, practitioner_id, title, description, instructions, category, is_system, estimated_minutes,
    calculation_type, formula, categories, global_ranges, status
  ) values (
    v_phq9_id,
    null,
    'Patient Health Questionnaire-9 (PHQ-9)',
    'A standardized depression screening instrument measuring symptom severity over the previous 2 weeks.',
    'Over the last 2 weeks, how often have you been bothered by any of the following problems? Please select the option that best reflects your experience.',
    'DEPRESSION',
    true,
    5,
    'TOTAL_SUM',
    null,
    jsonb_build_array(
      jsonb_build_object('id', 'depression', 'name', 'Depression', 'aggregation', 'SUM', 'multiplier', 1)
    ),
    jsonb_build_array(
      jsonb_build_object('min', 0, 'max', 4, 'label', 'Minimal or None', 'severity', 'normal', 'description', 'Symptoms suggest absent or minimal depression.'),
      jsonb_build_object('min', 5, 'max', 9, 'label', 'Mild Depression', 'severity', 'mild', 'description', 'Watchful waiting; repeat at follow-up.'),
      jsonb_build_object('min', 10, 'max', 14, 'label', 'Moderate Depression', 'severity', 'moderate', 'description', 'Counseling, follow-up, and clinical consideration.'),
      jsonb_build_object('min', 15, 'max', 19, 'label', 'Moderately Severe Depression', 'severity', 'severe', 'description', 'Active treatment with psychotherapy and/or medical evaluation.'),
      jsonb_build_object('min', 20, 'max', 27, 'label', 'Severe Depression', 'severity', 'extremely_severe', 'description', 'Immediate clinical intervention and evaluation.')
    ),
    'ACTIVE'
  ) on conflict (id) do update set
    title = excluded.title,
    description = excluded.description,
    instructions = excluded.instructions,
    global_ranges = excluded.global_ranges;

  -- PHQ-9 Questions
  delete from public.assessment_question where template_id = v_phq9_id;
  
  insert into public.assessment_question (template_id, question_order, prompt, question_type, subscale_id, is_required, options, critical_alert_threshold) values
    (v_phq9_id, 1, 'Little interest or pleasure in doing things', 'LIKERT', 'depression', true, v_phq_options, null),
    (v_phq9_id, 2, 'Feeling down, depressed, or hopeless', 'LIKERT', 'depression', true, v_phq_options, null),
    (v_phq9_id, 3, 'Trouble falling or staying asleep, or sleeping too much', 'LIKERT', 'depression', true, v_phq_options, null),
    (v_phq9_id, 4, 'Feeling tired or having little energy', 'LIKERT', 'depression', true, v_phq_options, null),
    (v_phq9_id, 5, 'Poor appetite or overeating', 'LIKERT', 'depression', true, v_phq_options, null),
    (v_phq9_id, 6, 'Feeling bad about yourself — or that you are a failure or have let yourself or your family down', 'LIKERT', 'depression', true, v_phq_options, null),
    (v_phq9_id, 7, 'Trouble concentrating on things, such as reading the newspaper or watching television', 'LIKERT', 'depression', true, v_phq_options, null),
    (v_phq9_id, 8, 'Moving or speaking so slowly that other people could have noticed? Or the opposite — being so fidgety or restless that you have been moving around a lot more than usual', 'LIKERT', 'depression', true, v_phq_options, null),
    (v_phq9_id, 9, 'Thoughts that you would be better off dead or of hurting yourself in some way', 'LIKERT', 'depression', true, v_phq_options, 1);

  -- 2. Insert DASS-21 Template
  insert into public.assessment_template (
    id, practitioner_id, title, description, instructions, category, is_system, estimated_minutes,
    calculation_type, formula, categories, global_ranges, status
  ) values (
    v_dass21_id,
    null,
    'Depression Anxiety Stress Scales (DASS-21)',
    'A 21-item psychometric instrument measuring the negative emotional states of depression, anxiety, and stress.',
    'Please read each statement and select a number 0, 1, 2 or 3 which indicates how much the statement applied to you over the past week. There are no right or wrong answers. Do not spend too much time on any statement.',
    'GENERAL',
    true,
    8,
    'SUBSCALE_ONLY',
    null,
    jsonb_build_array(
      jsonb_build_object(
        'id', 'depression',
        'name', 'Depression',
        'aggregation', 'SUM',
        'multiplier', 2,
        'ranges', jsonb_build_array(
          jsonb_build_object('min', 0, 'max', 9, 'label', 'Normal', 'severity', 'normal'),
          jsonb_build_object('min', 10, 'max', 13, 'label', 'Mild', 'severity', 'mild'),
          jsonb_build_object('min', 14, 'max', 20, 'label', 'Moderate', 'severity', 'moderate'),
          jsonb_build_object('min', 21, 'max', 27, 'label', 'Severe', 'severity', 'severe'),
          jsonb_build_object('min', 28, 'max', 99, 'label', 'Extremely Severe', 'severity', 'extremely_severe')
        )
      ),
      jsonb_build_object(
        'id', 'anxiety',
        'name', 'Anxiety',
        'aggregation', 'SUM',
        'multiplier', 2,
        'ranges', jsonb_build_array(
          jsonb_build_object('min', 0, 'max', 7, 'label', 'Normal', 'severity', 'normal'),
          jsonb_build_object('min', 8, 'max', 9, 'label', 'Mild', 'severity', 'mild'),
          jsonb_build_object('min', 10, 'max', 14, 'label', 'Moderate', 'severity', 'moderate'),
          jsonb_build_object('min', 15, 'max', 19, 'label', 'Severe', 'severity', 'severe'),
          jsonb_build_object('min', 20, 'max', 99, 'label', 'Extremely Severe', 'severity', 'extremely_severe')
        )
      ),
      jsonb_build_object(
        'id', 'stress',
        'name', 'Stress',
        'aggregation', 'SUM',
        'multiplier', 2,
        'ranges', jsonb_build_array(
          jsonb_build_object('min', 0, 'max', 14, 'label', 'Normal', 'severity', 'normal'),
          jsonb_build_object('min', 15, 'max', 18, 'label', 'Mild', 'severity', 'mild'),
          jsonb_build_object('min', 19, 'max', 25, 'label', 'Moderate', 'severity', 'moderate'),
          jsonb_build_object('min', 26, 'max', 33, 'label', 'Severe', 'severity', 'severe'),
          jsonb_build_object('min', 34, 'max', 99, 'label', 'Extremely Severe', 'severity', 'extremely_severe')
        )
      )
    ),
    '[]'::jsonb,
    'ACTIVE'
  ) on conflict (id) do update set
    title = excluded.title,
    description = excluded.description,
    instructions = excluded.instructions,
    categories = excluded.categories;

  -- DASS-21 Questions
  delete from public.assessment_question where template_id = v_dass21_id;

  insert into public.assessment_question (template_id, question_order, prompt, question_type, subscale_id, is_required, options) values
    (v_dass21_id, 1, 'I found it hard to wind down', 'LIKERT', 'stress', true, v_dass_options),
    (v_dass21_id, 2, 'I was aware of dryness of my mouth', 'LIKERT', 'anxiety', true, v_dass_options),
    (v_dass21_id, 3, 'I couldn''t seem to experience any positive feeling at all', 'LIKERT', 'depression', true, v_dass_options),
    (v_dass21_id, 4, 'I experienced breathing difficulty (e.g. excessively rapid breathing, breathlessness in the absence of physical exertion)', 'LIKERT', 'anxiety', true, v_dass_options),
    (v_dass21_id, 5, 'I found it difficult to work up the initiative to do things', 'LIKERT', 'depression', true, v_dass_options),
    (v_dass21_id, 6, 'I tended to over-react to situations', 'LIKERT', 'stress', true, v_dass_options),
    (v_dass21_id, 7, 'I experienced trembling (e.g. in the hands)', 'LIKERT', 'anxiety', true, v_dass_options),
    (v_dass21_id, 8, 'I felt that I was using a lot of nervous energy', 'LIKERT', 'stress', true, v_dass_options),
    (v_dass21_id, 9, 'I was worried about situations in which I might panic and make a fool of myself', 'LIKERT', 'anxiety', true, v_dass_options),
    (v_dass21_id, 10, 'I felt that I had nothing to look forward to', 'LIKERT', 'depression', true, v_dass_options),
    (v_dass21_id, 11, 'I found myself getting agitated', 'LIKERT', 'stress', true, v_dass_options),
    (v_dass21_id, 12, 'I found it difficult to relax', 'LIKERT', 'stress', true, v_dass_options),
    (v_dass21_id, 13, 'I felt down-hearted and blue', 'LIKERT', 'depression', true, v_dass_options),
    (v_dass21_id, 14, 'I was intolerant of anything that kept me from getting on with what I was doing', 'LIKERT', 'stress', true, v_dass_options),
    (v_dass21_id, 15, 'I felt I was close to panic', 'LIKERT', 'anxiety', true, v_dass_options),
    (v_dass21_id, 16, 'I was unable to become enthusiastic about anything', 'LIKERT', 'depression', true, v_dass_options),
    (v_dass21_id, 17, 'I felt I wasn''t worth much as a person', 'LIKERT', 'depression', true, v_dass_options),
    (v_dass21_id, 18, 'I felt that I was rather touchy', 'LIKERT', 'stress', true, v_dass_options),
    (v_dass21_id, 19, 'I was aware of the action of my heart in the absence of physical exertion (e.g. sense of heart rate increase, heart missing a beat)', 'LIKERT', 'anxiety', true, v_dass_options),
    (v_dass21_id, 20, 'I felt scared without any good reason', 'LIKERT', 'anxiety', true, v_dass_options),
    (v_dass21_id, 21, 'I felt that life was meaningless', 'LIKERT', 'depression', true, v_dass_options);

  -- 3. Insert GAD-7 Template
  insert into public.assessment_template (
    id, practitioner_id, title, description, instructions, category, is_system, estimated_minutes,
    calculation_type, formula, categories, global_ranges, status
  ) values (
    v_gad7_id,
    null,
    'Generalised Anxiety Disorder-7 (GAD-7)',
    'A standardized 7-item clinical scale to screen for and assess the severity of generalised anxiety disorder.',
    'Over the last 2 weeks, how often have you been bothered by the following problems? Please select the option that best describes your feelings.',
    'ANXIETY',
    true,
    4,
    'TOTAL_SUM',
    null,
    jsonb_build_array(
      jsonb_build_object('id', 'anxiety', 'name', 'Anxiety', 'aggregation', 'SUM', 'multiplier', 1)
    ),
    jsonb_build_array(
      jsonb_build_object('min', 0, 'max', 4, 'label', 'Minimal Anxiety', 'severity', 'normal', 'description', 'Score indicates minimal symptoms of generalized anxiety.'),
      jsonb_build_object('min', 5, 'max', 9, 'label', 'Mild Anxiety', 'severity', 'mild', 'description', 'Mild anxiety symptoms present; monitor at subsequent visits.'),
      jsonb_build_object('min', 10, 'max', 14, 'label', 'Moderate Anxiety', 'severity', 'moderate', 'description', 'Possible clinically significant condition; clinical evaluation advised.'),
      jsonb_build_object('min', 15, 'max', 21, 'label', 'Severe Anxiety', 'severity', 'severe', 'description', 'Active treatment with psychotherapy and medical consideration.')
    ),
    'ACTIVE'
  ) on conflict (id) do update set
    title = excluded.title,
    description = excluded.description,
    instructions = excluded.instructions,
    global_ranges = excluded.global_ranges;

  -- GAD-7 Questions
  delete from public.assessment_question where template_id = v_gad7_id;

  insert into public.assessment_question (template_id, question_order, prompt, question_type, subscale_id, is_required, options) values
    (v_gad7_id, 1, 'Feeling nervous, anxious, or on edge', 'LIKERT', 'anxiety', true, v_phq_options),
    (v_gad7_id, 2, 'Not being able to stop or control worrying', 'LIKERT', 'anxiety', true, v_phq_options),
    (v_gad7_id, 3, 'Worrying too much about different things', 'LIKERT', 'anxiety', true, v_phq_options),
    (v_gad7_id, 4, 'Trouble relaxing', 'LIKERT', 'anxiety', true, v_phq_options),
    (v_gad7_id, 5, 'Being so restless that it is hard to sit still', 'LIKERT', 'anxiety', true, v_phq_options),
    (v_gad7_id, 6, 'Becoming easily annoyed or irritable', 'LIKERT', 'anxiety', true, v_phq_options),
    (v_gad7_id, 7, 'Feeling afraid, as if something awful might happen', 'LIKERT', 'anxiety', true, v_phq_options);

end $$;
