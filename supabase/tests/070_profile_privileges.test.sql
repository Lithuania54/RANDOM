begin;

create extension if not exists pgtap with schema extensions;
select plan(6);

insert into auth.users (id, email, raw_user_meta_data, raw_app_meta_data)
values
  ('10000000-0000-4000-8000-000000000011', 'profile-owner@test.invalid', '{"display_name":"Profile Owner"}', '{}'::jsonb),
  ('10000000-0000-4000-8000-000000000012', 'profile-other@test.invalid', '{"display_name":"Profile Other"}', '{}'::jsonb);

select ok(
  has_column_privilege('authenticated', 'public.profiles', 'display_name', 'update')
  and has_column_privilege('authenticated', 'public.profiles', 'avatar_path', 'update')
  and not has_column_privilege('authenticated', 'public.profiles', 'contributor_status', 'update')
  and not has_table_privilege('authenticated', 'public.profiles', 'insert'),
  'authenticated members can update only public presentation fields'
);

set local role authenticated;
set local "request.jwt.claims" =
  '{"sub":"10000000-0000-4000-8000-000000000011","role":"authenticated"}';

select lives_ok(
  $$update public.profiles set display_name = 'Renamed Owner' where id = '10000000-0000-4000-8000-000000000011'$$,
  'owner can rename their profile'
);
select is(
  (select display_name from public.profiles where id = '10000000-0000-4000-8000-000000000011'),
  'Renamed Owner',
  'owner rename persists'
);
select throws_ok(
  $$update public.profiles set contributor_status = 'trusted' where id = '10000000-0000-4000-8000-000000000011'$$,
  '42501',
  'permission denied for table profiles',
  'owner cannot promote their contributor status'
);
select throws_ok(
  $$insert into public.profiles (id, display_name) values ('10000000-0000-4000-8000-000000000013', 'Forged Profile')$$,
  '42501',
  'permission denied for table profiles',
  'authenticated users cannot forge profile creation'
);

set local "request.jwt.claims" =
  '{"sub":"10000000-0000-4000-8000-000000000012","role":"authenticated"}';
update public.profiles set display_name = 'Forged Other Name'
  where id = '10000000-0000-4000-8000-000000000011';
reset role;
select is(
  (select display_name from public.profiles where id = '10000000-0000-4000-8000-000000000011'),
  'Renamed Owner',
  'other users cannot update an owner profile'
);

select * from finish();
rollback;
