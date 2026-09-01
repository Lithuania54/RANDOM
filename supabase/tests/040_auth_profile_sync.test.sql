begin;

create extension if not exists pgtap with schema extensions;
select plan(12);

select has_function(
  'private',
  'ensure_auth_profile',
  array['uuid', 'text'],
  'idempotent profile synchronization function exists outside exposed schemas'
);
select has_function(
  'public',
  'handle_new_auth_user',
  array[]::text[],
  'Auth trigger function exists'
);
select trigger_is(
  'auth',
  'users',
  'on_auth_user_created',
  'public',
  'handle_new_auth_user',
  'new Auth users invoke profile synchronization'
);

insert into auth.users (id, email, raw_user_meta_data, raw_app_meta_data)
values (
  '10000000-0000-4000-8000-000000000006',
  'stage6-trigger@test.invalid',
  '{"display_name":"Stage 6 Explorer","contributor_status":"trusted","onboarding_state":"completed"}'::jsonb,
  '{}'::jsonb
);

select is(
  (select count(*) from public.profiles where id = '10000000-0000-4000-8000-000000000006'),
  1::bigint,
  'signup creates exactly one profile'
);
select is(
  (select display_name from public.profiles where id = '10000000-0000-4000-8000-000000000006'),
  'Stage 6 Explorer',
  'signup copies only the supported display name metadata'
);
select is(
  (select contributor_status from public.profiles where id = '10000000-0000-4000-8000-000000000006'),
  'member',
  'browser metadata cannot set protected contributor status'
);
select is(
  (select count(*) from public.profile_settings where user_id = '10000000-0000-4000-8000-000000000006'),
  1::bigint,
  'signup creates exactly one private settings row'
);
select is(
  (select onboarding_state from public.profile_settings where user_id = '10000000-0000-4000-8000-000000000006'),
  'not_started',
  'taste onboarding remains explicitly unstarted'
);

select lives_ok(
  $$select private.ensure_auth_profile('10000000-0000-4000-8000-000000000006', 'Changed by retry')$$,
  'profile synchronization can be safely retried'
);
select is(
  (select count(*) from public.profiles where id = '10000000-0000-4000-8000-000000000006'),
  1::bigint,
  'retry does not duplicate the profile'
);
select is(
  (select display_name from public.profiles where id = '10000000-0000-4000-8000-000000000006'),
  'Stage 6 Explorer',
  'retry does not overwrite user-owned profile state'
);
select ok(
  not has_function_privilege('anon', 'private.ensure_auth_profile(uuid, text)', 'execute')
    and not has_function_privilege('authenticated', 'private.ensure_auth_profile(uuid, text)', 'execute')
    and not has_function_privilege('anon', 'public.handle_new_auth_user()', 'execute')
    and not has_function_privilege('authenticated', 'public.handle_new_auth_user()', 'execute'),
  'client roles cannot invoke trusted profile synchronization functions'
);

select * from finish();
rollback;
