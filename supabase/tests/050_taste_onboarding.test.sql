begin;

create extension if not exists pgtap with schema extensions;
select plan(43);

select has_table('public', 'onboarding_answers', 'current onboarding answers are normalized');
select has_table('public', 'onboarding_events', 'onboarding history is stored separately');
select has_column('public', 'profile_settings', 'onboarding_version', 'settings track the definition version');
select has_column('public', 'profile_settings', 'onboarding_revision', 'settings expose an optimistic revision');
select has_function(
  'public',
  'save_onboarding_answer',
  array['text', 'text', 'text', 'text', 'text', 'bigint', 'uuid', 'jsonb'],
  'atomic answer and preference projection function exists'
);
select has_function(
  'public',
  'set_onboarding_state',
  array['text', 'text', 'text', 'bigint', 'uuid'],
  'start and skip state function exists'
);
select has_function(
  'public',
  'reset_onboarding',
  array['bigint', 'uuid'],
  'bounded onboarding reset function exists'
);
select ok(
  not has_function_privilege(
    'anon',
    'public.save_onboarding_answer(text, text, text, text, text, bigint, uuid, jsonb)',
    'execute'
  ),
  'anonymous cannot execute answer persistence'
);
select ok(
  has_function_privilege(
    'authenticated',
    'public.save_onboarding_answer(text, text, text, text, text, bigint, uuid, jsonb)',
    'execute'
  )
  and has_function_privilege(
    'authenticated',
    'public.set_onboarding_state(text, text, text, bigint, uuid)',
    'execute'
  )
  and has_function_privilege(
    'authenticated',
    'public.reset_onboarding(bigint, uuid)',
    'execute'
  ),
  'authenticated users can execute only the reviewed onboarding mutation boundary'
);

insert into auth.users (id, email, raw_user_meta_data, raw_app_meta_data)
values
  (
    '10000000-0000-4000-8000-000000000007',
    'stage7-user-a@test.invalid',
    '{"display_name":"Stage 7 User A"}'::jsonb,
    '{}'::jsonb
  ),
  (
    '10000000-0000-4000-8000-000000000008',
    'stage7-user-b@test.invalid',
    '{"display_name":"Stage 7 User B"}'::jsonb,
    '{}'::jsonb
  );

set local role anon;
select throws_ok(
  $$select * from public.onboarding_answers$$,
  '42501',
  'permission denied for table onboarding_answers',
  'anonymous cannot read current answers'
);
select throws_ok(
  $$select * from public.onboarding_events$$,
  '42501',
  'permission denied for table onboarding_events',
  'anonymous cannot read onboarding history'
);
reset role;

set local role authenticated;
set local "request.jwt.claims" =
  '{"sub":"10000000-0000-4000-8000-000000000007","role":"authenticated"}';

select throws_ok(
  $$insert into public.onboarding_answers (user_id, onboarding_version, question_id, answer_key) values ('10000000-0000-4000-8000-000000000007', 'vilnius-taste-v1', 'garden-or-market', 'a')$$,
  '42501',
  'permission denied for table onboarding_answers',
  'owners cannot bypass the atomic answer function'
);
select lives_ok(
  $$select * from public.set_onboarding_state('vilnius-taste-v1', 'in_progress', 'garden-or-market', 0, '71000000-0000-4000-8000-000000000001')$$,
  'owner can start onboarding from revision zero'
);
select is(
  (select onboarding_state from public.profile_settings),
  'in_progress',
  'start persists explicit in-progress state'
);
select is(
  (select onboarding_revision from public.profile_settings),
  1::bigint,
  'start advances the optimistic revision'
);
select lives_ok(
  $$select * from public.save_onboarding_answer(
    'vilnius-taste-v1',
    'garden-or-market',
    'a',
    'old-walls-or-new-lines',
    'in_progress',
    1,
    '71000000-0000-4000-8000-000000000002',
    '[{"stable_key":"quiet","value":0.42,"confidence":0.18}]'::jsonb
  )$$,
  'owner can atomically save an answer and derived preference'
);
select is(
  (select count(*) from public.onboarding_answers),
  1::bigint,
  'one current answer is stored'
);
select is(
  (select source from public.user_preferences where user_id = '10000000-0000-4000-8000-000000000007'),
  'onboarding',
  'Stage 7 projection uses the onboarding source'
);
select is(
  (select rule_version from public.user_preferences where user_id = '10000000-0000-4000-8000-000000000007'),
  'vilnius-taste-v1',
  'preference projection retains its derivation version'
);
select is(
  (select count(*) from public.onboarding_events),
  2::bigint,
  'start and answer operations are recorded privately'
);
select is(
  (
    select was_duplicate
    from public.save_onboarding_answer(
      'vilnius-taste-v1',
      'garden-or-market',
      'a',
      'old-walls-or-new-lines',
      'in_progress',
      1,
      '71000000-0000-4000-8000-000000000002',
      '[{"stable_key":"quiet","value":0.42,"confidence":0.18}]'::jsonb
    )
  ),
  true,
  'retrying an operation ID is reported as an idempotent duplicate'
);
select is(
  (select count(*) from public.onboarding_events),
  2::bigint,
  'an idempotent retry does not append history'
);
select lives_ok(
  $$select * from public.save_onboarding_answer(
    'vilnius-taste-v1',
    'garden-or-market',
    'b',
    'old-walls-or-new-lines',
    'in_progress',
    2,
    '71000000-0000-4000-8000-000000000003',
    '[{"stable_key":"quiet","value":-0.34,"confidence":0.16}]'::jsonb
  )$$,
  'changing an answer replaces the current deterministic projection'
);
select is(
  (select answer_key from public.onboarding_answers),
  'b',
  'the changed answer replaces the prior current answer'
);
select ok(
  (select value < 0 from public.user_preferences where user_id = '10000000-0000-4000-8000-000000000007'),
  'the recomputed preference no longer retains the old positive weight'
);
select is(
  (
    select previous_answer_key
    from public.onboarding_events
    where operation_id = '71000000-0000-4000-8000-000000000003'
  ),
  'a',
  'private history records the answer that was changed'
);
select throws_ok(
  $$select * from public.save_onboarding_answer(
    'vilnius-taste-v1',
    'nearby-or-detour',
    'a',
    '',
    'completed',
    3,
    '71000000-0000-4000-8000-000000000004',
    '[{"stable_key":"quiet","value":1.2,"confidence":0.5}]'::jsonb
  )$$,
  '22023',
  'invalid onboarding preference projection',
  'the database rejects out-of-range preference projections'
);
select is(
  (select onboarding_revision from public.profile_settings),
  3::bigint,
  'an invalid projection leaves the revision unchanged'
);
select throws_ok(
  $$select * from public.save_onboarding_answer(
    'vilnius-taste-v1',
    'nearby-or-detour',
    'a',
    '',
    'completed',
    2,
    '71000000-0000-4000-8000-000000000005',
    '[]'::jsonb
  )$$,
  '40001',
  'stale onboarding revision',
  'a stale tab cannot overwrite a newer answer set'
);
reset role;

set local role authenticated;
set local "request.jwt.claims" =
  '{"sub":"10000000-0000-4000-8000-000000000008","role":"authenticated"}';
select is(
  (select count(*) from public.onboarding_answers),
  0::bigint,
  'User B cannot read User A current answers'
);
select is(
  (select count(*) from public.onboarding_events),
  0::bigint,
  'User B cannot read User A answer history'
);
select is(
  (select count(*) from public.user_preferences),
  0::bigint,
  'User B cannot read User A preference vector'
);
select throws_ok(
  $$insert into public.onboarding_events (operation_id, user_id, onboarding_version, event_type, revision) values ('71000000-0000-4000-8000-000000000010', '10000000-0000-4000-8000-000000000007', 'vilnius-taste-v1', 'skip', 9)$$,
  '42501',
  'permission denied for table onboarding_events',
  'User B cannot forge User A history'
);
select lives_ok(
  $$select * from public.set_onboarding_state('vilnius-taste-v1', 'skipped', 'side-street-or-landmark', 0, '71000000-0000-4000-8000-000000000011')$$,
  'User B can skip only their own onboarding'
);
select is(
  (select onboarding_state from public.profile_settings),
  'skipped',
  'whole-flow skip is an explicit resumable state'
);
reset role;

select is(
  (
    select onboarding_revision
    from public.profile_settings
    where user_id = '10000000-0000-4000-8000-000000000007'
  ),
  3::bigint,
  'User B mutation did not alter User A revision'
);

set local role authenticated;
set local "request.jwt.claims" =
  '{"sub":"10000000-0000-4000-8000-000000000007","role":"authenticated"}';
set local role postgres;
insert into public.user_preferences (user_id, trait_id, value, confidence, source)
select '10000000-0000-4000-8000-000000000007', id, 0.5, 0.4, 'manual'
from public.trait_definitions
where stable_key = 'active';
set local role authenticated;

select lives_ok(
  $$select * from public.reset_onboarding(3, '71000000-0000-4000-8000-000000000012')$$,
  'owner can deliberately reset current onboarding evidence'
);
select is(
  (select count(*) from public.onboarding_answers),
  0::bigint,
  'reset removes current onboarding answers'
);
select is(
  (select count(*) from public.user_preferences where source = 'onboarding'),
  0::bigint,
  'reset removes onboarding-derived preferences'
);
select is(
  (select count(*) from public.user_preferences where source = 'manual'),
  1::bigint,
  'reset preserves non-onboarding preference evidence'
);
select is(
  (select count(*) from public.onboarding_events),
  4::bigint,
  'reset retains prior private history and appends its own event'
);
select is(
  (select onboarding_state from public.profile_settings),
  'not_started',
  'reset returns onboarding to the explicit initial state'
);
select is(
  (select onboarding_revision from public.profile_settings),
  4::bigint,
  'reset advances rather than rewinds the concurrency revision'
);

select * from finish();
rollback;
