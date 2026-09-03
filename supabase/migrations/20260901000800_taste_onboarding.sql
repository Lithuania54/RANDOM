-- Stage 7 versioned taste onboarding, answer history, and atomic preference projection.

alter table public.profile_settings
  drop constraint profile_settings_onboarding_state_check;

alter table public.profile_settings
  add constraint profile_settings_onboarding_state_check
    check (onboarding_state in ('not_started', 'in_progress', 'completed', 'skipped')),
  add column onboarding_version text,
  add column onboarding_question_id text,
  add column onboarding_revision bigint not null default 0
    check (onboarding_revision >= 0),
  add column onboarding_completed_at timestamptz;

alter table public.profile_settings
  add constraint profile_settings_onboarding_version_check
    check (
      onboarding_version is null
      or char_length(btrim(onboarding_version)) between 1 and 80
    ),
  add constraint profile_settings_onboarding_question_id_check
    check (
      onboarding_question_id is null
      or onboarding_question_id ~ '^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$'
    );

create table public.onboarding_answers (
  user_id uuid not null references public.profiles (id) on delete cascade,
  onboarding_version text not null
    check (char_length(btrim(onboarding_version)) between 1 and 80),
  question_id text not null
    check (question_id ~ '^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$'),
  answer_key text not null
    check (answer_key ~ '^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$'),
  answered_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, onboarding_version, question_id)
);

create table public.onboarding_events (
  id uuid primary key default gen_random_uuid(),
  operation_id uuid not null,
  user_id uuid not null references public.profiles (id) on delete cascade,
  onboarding_version text,
  event_type text not null
    check (event_type in ('answer', 'start', 'skip', 'reset')),
  question_id text,
  previous_answer_key text,
  answer_key text,
  revision bigint not null check (revision > 0),
  created_at timestamptz not null default now(),
  unique (user_id, operation_id),
  check (
    (event_type = 'answer' and onboarding_version is not null and question_id is not null and answer_key is not null)
    or (event_type <> 'answer' and question_id is null and answer_key is null)
  )
);

comment on table public.onboarding_answers is
  'Private current answer set for deterministic Stage 7 preference recomputation.';
comment on table public.onboarding_events is
  'Private append-only onboarding operation history used for audit and retry idempotency.';

revoke all on table public.onboarding_answers, public.onboarding_events
  from anon, authenticated;
grant select on table public.onboarding_answers, public.onboarding_events
  to authenticated;
grant all on table public.onboarding_answers, public.onboarding_events
  to service_role;

alter table public.onboarding_answers enable row level security;
alter table public.onboarding_events enable row level security;

create policy onboarding_answers_owner_select
  on public.onboarding_answers for select to authenticated
  using ((select auth.uid()) is not null and (select auth.uid()) = user_id);

create policy onboarding_events_owner_select
  on public.onboarding_events for select to authenticated
  using ((select auth.uid()) is not null and (select auth.uid()) = user_id);

create index onboarding_events_user_created_idx
  on public.onboarding_events (user_id, created_at desc);

create or replace function public.save_onboarding_answer(
  p_onboarding_version text,
  p_question_id text,
  p_answer_key text,
  p_current_question_id text,
  p_state text,
  p_expected_revision bigint,
  p_operation_id uuid,
  p_preferences jsonb
)
returns table (new_revision bigint, was_duplicate boolean)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_current_revision bigint;
  v_duplicate_revision bigint;
  v_previous_answer text;
  v_new_revision bigint;
begin
  if v_user_id is null then
    raise exception using errcode = '42501', message = 'authentication required';
  end if;

  if p_onboarding_version is null
    or char_length(btrim(p_onboarding_version)) not between 1 and 80
    or p_question_id !~ '^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$'
    or p_answer_key !~ '^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$'
    or (p_current_question_id <> '' and p_current_question_id !~ '^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$')
    or p_state not in ('in_progress', 'completed')
    or p_expected_revision < 0
    or p_operation_id is null
    or jsonb_typeof(coalesce(p_preferences, '[]'::jsonb)) <> 'array'
  then
    raise exception using errcode = '22023', message = 'invalid onboarding answer payload';
  end if;

  select event.revision
  into v_duplicate_revision
  from public.onboarding_events as event
  where event.user_id = v_user_id
    and event.operation_id = p_operation_id;

  if found then
    return query select v_duplicate_revision, true;
    return;
  end if;

  select settings.onboarding_revision
  into v_current_revision
  from public.profile_settings as settings
  where settings.user_id = v_user_id
  for update;

  if not found then
    raise exception using errcode = '23503', message = 'profile settings are missing';
  end if;

  if v_current_revision <> p_expected_revision then
    raise exception using errcode = '40001', message = 'stale onboarding revision';
  end if;

  if exists (
    select 1
    from jsonb_to_recordset(coalesce(p_preferences, '[]'::jsonb))
      as preference(stable_key text, value numeric, confidence numeric)
    left join public.trait_definitions as trait
      on trait.stable_key = preference.stable_key and trait.is_active
    where trait.id is null
      or preference.value is null
      or preference.value < -1
      or preference.value > 1
      or preference.confidence is null
      or preference.confidence < 0
      or preference.confidence > 1
  ) then
    raise exception using errcode = '22023', message = 'invalid onboarding preference projection';
  end if;

  if (
    select count(*)
    from jsonb_to_recordset(coalesce(p_preferences, '[]'::jsonb))
      as preference(stable_key text)
  ) <> (
    select count(distinct preference.stable_key)
    from jsonb_to_recordset(coalesce(p_preferences, '[]'::jsonb))
      as preference(stable_key text)
  ) then
    raise exception using errcode = '22023', message = 'duplicate onboarding preference trait';
  end if;

  select answer.answer_key
  into v_previous_answer
  from public.onboarding_answers as answer
  where answer.user_id = v_user_id
    and answer.onboarding_version = p_onboarding_version
    and answer.question_id = p_question_id;

  v_new_revision := v_current_revision + 1;

  insert into public.onboarding_answers (
    user_id,
    onboarding_version,
    question_id,
    answer_key
  ) values (
    v_user_id,
    p_onboarding_version,
    p_question_id,
    p_answer_key
  )
  on conflict (user_id, onboarding_version, question_id) do update
    set answer_key = excluded.answer_key,
        answered_at = now(),
        updated_at = now();

  delete from public.user_preferences as preference
  where preference.user_id = v_user_id
    and preference.source = 'onboarding';

  insert into public.user_preferences (
    user_id,
    trait_id,
    value,
    confidence,
    source,
    rule_version
  )
  select
    v_user_id,
    trait.id,
    preference.value,
    preference.confidence,
    'onboarding',
    p_onboarding_version
  from jsonb_to_recordset(coalesce(p_preferences, '[]'::jsonb))
    as preference(stable_key text, value numeric, confidence numeric)
  join public.trait_definitions as trait
    on trait.stable_key = preference.stable_key and trait.is_active
  on conflict (user_id, trait_id) do update
    set value = excluded.value,
        confidence = excluded.confidence,
        source = excluded.source,
        rule_version = excluded.rule_version,
        updated_at = now();

  update public.profile_settings
  set onboarding_state = p_state,
      onboarding_version = p_onboarding_version,
      onboarding_question_id = nullif(p_current_question_id, ''),
      onboarding_revision = v_new_revision,
      onboarding_completed_at = case when p_state = 'completed' then now() else null end,
      updated_at = now()
  where user_id = v_user_id;

  insert into public.onboarding_events (
    operation_id,
    user_id,
    onboarding_version,
    event_type,
    question_id,
    previous_answer_key,
    answer_key,
    revision
  ) values (
    p_operation_id,
    v_user_id,
    p_onboarding_version,
    'answer',
    p_question_id,
    v_previous_answer,
    p_answer_key,
    v_new_revision
  );

  return query select v_new_revision, false;
end;
$$;

create or replace function public.set_onboarding_state(
  p_onboarding_version text,
  p_state text,
  p_current_question_id text,
  p_expected_revision bigint,
  p_operation_id uuid
)
returns table (new_revision bigint, was_duplicate boolean)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_current_revision bigint;
  v_duplicate_revision bigint;
  v_new_revision bigint;
begin
  if v_user_id is null then
    raise exception using errcode = '42501', message = 'authentication required';
  end if;

  if p_onboarding_version is null
    or char_length(btrim(p_onboarding_version)) not between 1 and 80
    or p_state not in ('in_progress', 'skipped')
    or (p_current_question_id <> '' and p_current_question_id !~ '^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$')
    or p_expected_revision < 0
    or p_operation_id is null
  then
    raise exception using errcode = '22023', message = 'invalid onboarding state payload';
  end if;

  select event.revision
  into v_duplicate_revision
  from public.onboarding_events as event
  where event.user_id = v_user_id
    and event.operation_id = p_operation_id;

  if found then
    return query select v_duplicate_revision, true;
    return;
  end if;

  select settings.onboarding_revision
  into v_current_revision
  from public.profile_settings as settings
  where settings.user_id = v_user_id
  for update;

  if not found then
    raise exception using errcode = '23503', message = 'profile settings are missing';
  end if;

  if v_current_revision <> p_expected_revision then
    raise exception using errcode = '40001', message = 'stale onboarding revision';
  end if;

  v_new_revision := v_current_revision + 1;

  update public.profile_settings
  set onboarding_state = p_state,
      onboarding_version = p_onboarding_version,
      onboarding_question_id = nullif(p_current_question_id, ''),
      onboarding_revision = v_new_revision,
      onboarding_completed_at = null,
      updated_at = now()
  where user_id = v_user_id;

  insert into public.onboarding_events (
    operation_id,
    user_id,
    onboarding_version,
    event_type,
    revision
  ) values (
    p_operation_id,
    v_user_id,
    p_onboarding_version,
    case when p_state = 'skipped' then 'skip' else 'start' end,
    v_new_revision
  );

  return query select v_new_revision, false;
end;
$$;

create or replace function public.reset_onboarding(
  p_expected_revision bigint,
  p_operation_id uuid
)
returns table (new_revision bigint, was_duplicate boolean)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_current_revision bigint;
  v_duplicate_revision bigint;
  v_current_version text;
  v_new_revision bigint;
begin
  if v_user_id is null then
    raise exception using errcode = '42501', message = 'authentication required';
  end if;

  if p_expected_revision < 0 or p_operation_id is null then
    raise exception using errcode = '22023', message = 'invalid onboarding reset payload';
  end if;

  select event.revision
  into v_duplicate_revision
  from public.onboarding_events as event
  where event.user_id = v_user_id
    and event.operation_id = p_operation_id;

  if found then
    return query select v_duplicate_revision, true;
    return;
  end if;

  select settings.onboarding_revision, settings.onboarding_version
  into v_current_revision, v_current_version
  from public.profile_settings as settings
  where settings.user_id = v_user_id
  for update;

  if not found then
    raise exception using errcode = '23503', message = 'profile settings are missing';
  end if;

  if v_current_revision <> p_expected_revision then
    raise exception using errcode = '40001', message = 'stale onboarding revision';
  end if;

  v_new_revision := v_current_revision + 1;

  delete from public.onboarding_answers as answer
  where answer.user_id = v_user_id;

  delete from public.user_preferences as preference
  where preference.user_id = v_user_id
    and preference.source = 'onboarding';

  update public.profile_settings
  set onboarding_state = 'not_started',
      onboarding_version = null,
      onboarding_question_id = null,
      onboarding_revision = v_new_revision,
      onboarding_completed_at = null,
      updated_at = now()
  where user_id = v_user_id;

  insert into public.onboarding_events (
    operation_id,
    user_id,
    onboarding_version,
    event_type,
    revision
  ) values (
    p_operation_id,
    v_user_id,
    v_current_version,
    'reset',
    v_new_revision
  );

  return query select v_new_revision, false;
end;
$$;

revoke all on function public.save_onboarding_answer(text, text, text, text, text, bigint, uuid, jsonb)
  from public, anon, authenticated;
revoke all on function public.set_onboarding_state(text, text, text, bigint, uuid)
  from public, anon, authenticated;
revoke all on function public.reset_onboarding(bigint, uuid)
  from public, anon, authenticated;

grant execute on function public.save_onboarding_answer(text, text, text, text, text, bigint, uuid, jsonb)
  to authenticated, service_role;
grant execute on function public.set_onboarding_state(text, text, text, bigint, uuid)
  to authenticated, service_role;
grant execute on function public.reset_onboarding(bigint, uuid)
  to authenticated, service_role;

comment on function public.save_onboarding_answer(text, text, text, text, text, bigint, uuid, jsonb) is
  'Atomically checks the owner revision, stores one current answer, replaces onboarding-derived preferences, and records an idempotent event.';
comment on function public.set_onboarding_state(text, text, text, bigint, uuid) is
  'Starts, resumes, or skips the current authenticated user onboarding with optimistic concurrency.';
comment on function public.reset_onboarding(bigint, uuid) is
  'Removes only current onboarding answers and onboarding-derived preferences while retaining private operation history.';
