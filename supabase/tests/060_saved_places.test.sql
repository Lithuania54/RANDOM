begin;
create extension if not exists pgtap with schema extensions;
select plan(22);
select has_table('public', 'saved_places', 'current state exists');
select has_table('private', 'saved_place_operations', 'retry ledger stays private');
select ok(not has_function_privilege('anon', 'public.set_saved_place(text,boolean,uuid)', 'execute'), 'anon cannot persist saves');
select ok(not has_table_privilege('authenticated', 'public.saved_places', 'insert'), 'client cannot forge owner or bypass transition');
select ok(not has_table_privilege('authenticated', 'private.saved_place_operations', 'select'), 'ledger remains private');

insert into auth.users(id,email,raw_user_meta_data,raw_app_meta_data) values
('10000000-0000-4000-8000-000000000009','save-a@test.invalid','{"display_name":"Save A"}','{}'),
('10000000-0000-4000-8000-000000000010','save-b@test.invalid','{"display_name":"Save B"}','{}');
set local role authenticated;
set local "request.jwt.claims" = '{"sub":"10000000-0000-4000-8000-000000000009","role":"authenticated"}';
select is((select is_saved from public.set_saved_place('vno-001',true,'90000000-0000-4000-8000-000000000001')), true, 'A saves for A');
select is((select count(*)::integer from public.saved_places), 1, 'one active record');
select is((select count(*)::integer from public.user_place_interactions where event_name='discovery_saved'), 1, 'one canonical event');
select is((select was_duplicate from public.set_saved_place('vno-001',true,'90000000-0000-4000-8000-000000000001')), true, 'exact retry is duplicate');
select is((select is_saved from public.set_saved_place('vno-001',true,'90000000-0000-4000-8000-000000000002')), true, 'new save intent is safe no-op');
select is((select count(*)::integer from public.user_place_interactions), 1, 'no-op does not emit event');
select throws_ok($$select * from public.set_saved_place('vno-001',false,'90000000-0000-4000-8000-000000000001')$$, '22023', 'Operation ID already used for a different intent', 'payload collision rejected');
select is((select is_saved from public.set_saved_place('vno-001',false,'90000000-0000-4000-8000-000000000003')), false, 'unsave persists');
select is((select is_saved from public.set_saved_place('vno-001',false,'90000000-0000-4000-8000-000000000004')), false, 'repeated unsave safe');
select is((select is_saved from public.set_saved_place('vno-001',true,'90000000-0000-4000-8000-000000000001')), false, 'old save retry cannot re-save after unsave');
select is((select count(*)::integer from public.user_place_interactions), 2, 'exactly save and unsave transitions');
select throws_ok($$insert into public.user_place_interactions(user_id,place_id,event_name,idempotency_key) select '10000000-0000-4000-8000-000000000009',id,'discovery_saved','forged-save' from public.places where stable_key='vno-001'$$, '42501', 'new row violates row-level security policy for table "user_place_interactions"', 'direct save event cannot diverge state');
select lives_ok($$select * from public.set_saved_place('vno-001',true,'90000000-0000-4000-8000-000000000005')$$, 'can save again');
set local "request.jwt.claims" = '{"sub":"10000000-0000-4000-8000-000000000010","role":"authenticated"}';
select is((select count(*)::integer from public.saved_places), 0, 'B cannot read A');
reset role;
update public.places set publication_state='archived' where stable_key='vno-001';
set local role authenticated;
set local "request.jwt.claims" = '{"sub":"10000000-0000-4000-8000-000000000009","role":"authenticated"}';
select is((select count(*)::integer from public.saved_places s join public.places p on p.id=s.place_id), 0, 'hidden canonical content cannot leak via saved join');
select throws_ok($$select * from public.set_saved_place('vno-001',true,'90000000-0000-4000-8000-000000000006')$$, 'P0002', 'Discovery unavailable', 'unpublished save rejected');
select is((select is_saved from public.set_saved_place('vno-001',false,'90000000-0000-4000-8000-000000000007')), false, 'owner can remove hidden save without reading restricted content');
select * from finish();
rollback;
