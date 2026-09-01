begin;

create extension if not exists pgtap with schema extensions;
select plan(23);

insert into auth.users (id, email, raw_user_meta_data, raw_app_meta_data)
values
  ('10000000-0000-4000-8000-000000000001', 'stage5-owner@test.invalid', '{}'::jsonb, '{}'::jsonb),
  ('10000000-0000-4000-8000-000000000002', 'stage5-other@test.invalid', '{}'::jsonb, '{}'::jsonb)
on conflict (id) do nothing;

insert into public.profiles (id, display_name)
values
  ('10000000-0000-4000-8000-000000000001', 'Stage 5 Owner'),
  ('10000000-0000-4000-8000-000000000002', 'Stage 5 Other')
on conflict (id) do update set display_name = excluded.display_name;

insert into public.profile_settings (user_id, home_locale, onboarding_state)
values
  ('10000000-0000-4000-8000-000000000001', 'lt-LT', 'completed'),
  ('10000000-0000-4000-8000-000000000002', 'en-GB', 'in_progress')
on conflict (user_id) do update set
  home_locale = excluded.home_locale,
  onboarding_state = excluded.onboarding_state;

insert into public.user_preferences (user_id, trait_id, value, confidence, source)
select '10000000-0000-4000-8000-000000000001', id, 0.8, 1, 'manual'
from public.trait_definitions where stable_key = 'quiet';
insert into public.user_preferences (user_id, trait_id, value, confidence, source)
select '10000000-0000-4000-8000-000000000002', id, -0.4, 1, 'manual'
from public.trait_definitions where stable_key = 'quiet';

set local role anon;
select is((select count(*) from public.places), 26::bigint, 'anonymous can read all published verified places');
select throws_ok(
  $$select * from public.user_preferences$$,
  '42501',
  'permission denied for table user_preferences',
  'anonymous cannot query preferences'
);
select throws_ok(
  $$select * from private.place_sources$$,
  '42501',
  'permission denied for schema private',
  'anonymous cannot query source records'
);
select is(
  (select count(*) from public.discoveries_near(25.2866, 54.6872, 5000, 10)),
  10::bigint,
  'anonymous can execute the bounded nearby RPC'
);
reset role;

set local role authenticated;
set local "request.jwt.claims" =
  '{"sub":"10000000-0000-4000-8000-000000000001","role":"authenticated"}';
select is((select count(*) from public.user_preferences), 1::bigint, 'owner reads only own preference');
select is(
  (select count(*) from public.profile_settings),
  1::bigint,
  'owner reads only own private profile settings'
);
select throws_ok(
  $$insert into public.user_preferences (user_id, trait_id, value, source) select '10000000-0000-4000-8000-000000000002', id, 1, 'manual' from public.trait_definitions where stable_key = 'active'$$,
  '42501',
  'new row violates row-level security policy for table "user_preferences"',
  'owner cannot insert another user preference'
);
select lives_ok(
  $$insert into public.user_place_interactions (user_id, place_id, event_name, idempotency_key) select '10000000-0000-4000-8000-000000000001', id, 'discovery_opened', 'rls-owner-event' from public.places where stable_key = 'vno-002'$$,
  'owner can append an own interaction'
);
select throws_ok(
  $$insert into public.user_place_interactions (user_id, place_id, event_name, idempotency_key) select '10000000-0000-4000-8000-000000000002', id, 'discovery_opened', 'rls-other-event' from public.places where stable_key = 'vno-002'$$,
  '42501',
  'new row violates row-level security policy for table "user_place_interactions"',
  'owner cannot append another user interaction'
);
select throws_ok(
  $$select * from private.place_sources$$,
  '42501',
  'permission denied for schema private',
  'normal authenticated user cannot query source records'
);
select lives_ok(
  $$insert into public.submissions (id, author_id, submission_type, target_place_id, proposed_fields, evidence) select '70000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'place_correction', id, '{"editorial_summary":"Correction proposal"}'::jsonb, '[{"url":"https://example.invalid/evidence"}]'::jsonb from public.places where stable_key = 'vno-002'$$,
  'owner can create a pending proposal separate from canonical place'
);
select throws_ok(
  $$update public.submissions set workflow_state = 'approved', resolved_at = now() where id = '70000000-0000-4000-8000-000000000001'$$,
  '42501',
  'permission denied for table submissions',
  'normal user cannot publish or approve a submission'
);
reset role;

set local role authenticated;
set local "request.jwt.claims" =
  '{"sub":"10000000-0000-4000-8000-000000000002","role":"authenticated"}';
select is(
  (select count(*) from public.submissions where id = '70000000-0000-4000-8000-000000000001'),
  0::bigint,
  'other authenticated user cannot read owner submission'
);
select is(
  (select count(*) from public.user_place_interactions where idempotency_key = 'rls-owner-event'),
  0::bigint,
  'other authenticated user cannot read owner interaction'
);
reset role;

set local role service_role;
select is((select count(*) from private.place_sources), 72::bigint, 'trusted service can read private source records');
select lives_ok(
  $$update public.submissions set workflow_state = 'approved', resolution_note = 'Stage 5 policy test', resolved_at = now() where id = '70000000-0000-4000-8000-000000000001'$$,
  'trusted service can perform the intended moderation transition'
);
select is(
  (select workflow_state from public.submissions where id = '70000000-0000-4000-8000-000000000001'),
  'approved',
  'trusted service moderation update persisted inside the test transaction'
);
reset role;

select ok(
  not exists (
    select 1
    from pg_class as relation
    join pg_namespace as namespace on namespace.oid = relation.relnamespace
    where namespace.nspname = 'public'
      and relation.relkind in ('r', 'p')
      and not relation.relrowsecurity
  ),
  'RLS is enabled on every public table'
);
select ok(
  not exists (
    select 1 from information_schema.role_table_grants
    where grantee = 'anon' and privilege_type in ('INSERT', 'UPDATE', 'DELETE')
      and table_schema = 'public'
  ),
  'anonymous has no public-table write grants'
);
select ok(
  not exists (
    select 1 from information_schema.role_table_grants
    where grantee in ('anon', 'authenticated') and table_schema in ('private', 'ingest')
  ),
  'client roles have no private or ingest table grants'
);
select ok(
  not has_schema_privilege('authenticated', 'private', 'usage')
    and not has_schema_privilege('authenticated', 'ingest', 'usage'),
  'authenticated has no usage on non-exposed schemas'
);
select ok(
  not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'profiles'
      and column_name in ('home_locale', 'onboarding_state')
  ),
  'public profiles remain structurally separated from private settings'
);
select is(
  (select count(*) from public.places where publication_state <> 'published'),
  0::bigint,
  'trusted test setup did not alter canonical publication state'
);

select * from finish();
rollback;
