begin;

create extension if not exists pgtap with schema extensions;
select plan(21);

select ok(
  not has_table_privilege('authenticated','public.profile_settings','insert')
    and not has_table_privilege('authenticated','public.profile_settings','update')
    and not has_table_privilege('authenticated','public.profile_settings','delete'),
  'profile settings are read-only to ordinary clients'
);
select ok(
  not has_table_privilege('authenticated','public.user_preferences','insert')
    and not has_table_privilege('authenticated','public.user_preferences','update')
    and not has_table_privilege('authenticated','public.user_preferences','delete'),
  'preference projection is workflow-only'
);
select ok(
  not has_table_privilege('authenticated','public.user_place_interactions','insert'),
  'interaction event table cannot be written directly'
);
select ok(
  not has_table_privilege('anon','public.profiles','select')
    and has_table_privilege('authenticated','public.profiles','select'),
  'anonymous profile enumeration is removed while owners retain reads'
);
select has_function(
  'public','record_recommendation_event',
  array['text','text','text','uuid','text','integer','text','boolean','text','text[]'],
  'bounded recommendation event function exists'
);
select ok(
  not has_function_privilege('anon','public.record_recommendation_event(text,text,text,uuid,text,integer,text,boolean,text,text[])','execute')
    and has_function_privilege('authenticated','public.record_recommendation_event(text,text,text,uuid,text,integer,text,boolean,text,text[])','execute'),
  'only authenticated callers can record recommendation events'
);
select is(
  (select proconfig::text from pg_proc where oid='public.record_recommendation_event(text,text,text,uuid,text,integer,text,boolean,text,text[])'::regprocedure),
  '{"search_path=\"\""}',
  'recommendation event function fixes an empty search path'
);
select ok(
  not has_function_privilege('authenticated','private.collection_command(uuid,text,jsonb)','execute')
    and not has_function_privilege('authenticated','private.route_command(uuid,text,jsonb)','execute')
    and not has_function_privilege('authenticated','private.community_command(uuid,text,jsonb)','execute'),
  'superseded implementation functions are private'
);

insert into auth.users(id,email,raw_user_meta_data,raw_app_meta_data) values
  ('10000000-0000-4000-8000-000000000101','release-owner@test.invalid','{"display_name":"Release Owner"}','{}'),
  ('10000000-0000-4000-8000-000000000102','release-other@test.invalid','{"display_name":"Release Other"}','{}');

set local role authenticated;
set local "request.jwt.claims"='{"sub":"10000000-0000-4000-8000-000000000101","role":"authenticated"}';

select is((select count(*) from public.profiles),1::bigint,
  'an authenticated caller sees only their own profile');
select throws_ok(
  $$update public.profile_settings set onboarding_state='completed' where user_id=auth.uid()$$,
  '42501','permission denied for table profile_settings',
  'raw onboarding-state update is denied'
);
select throws_ok(
  $$insert into public.user_preferences(user_id,trait_id,value,source)
    select auth.uid(),id,1,'behavior' from public.trait_definitions limit 1$$,
  '42501','permission denied for table user_preferences',
  'raw preference projection is denied'
);
select throws_ok(
  $$insert into public.user_place_interactions(user_id,place_id,event_name)
    select auth.uid(),id,'discovery_impression' from public.places limit 1$$,
  '42501','permission denied for table user_place_interactions',
  'raw recommendation event insertion is denied'
);
select lives_ok(
  $$select public.record_recommendation_event(
    '10000000-0000-4000-8000-000000000111:vilnius-rank-v1.1:quiet:vno-004:discovery_opened',
    'discovery_opened','vno-004','10000000-0000-4000-8000-000000000111',
    'quiet',1,'vilnius-rank-v1.1',false,'strong',array['lens_trait_fit','curated_evidence'])$$,
  'valid recommendation evidence is accepted through the RPC'
);
select is(
  (public.record_recommendation_event(
    '10000000-0000-4000-8000-000000000111:vilnius-rank-v1.1:quiet:vno-004:discovery_opened',
    'discovery_opened','vno-004','10000000-0000-4000-8000-000000000111',
    'quiet',1,'vilnius-rank-v1.1',false,'strong',array['lens_trait_fit','curated_evidence'])->>'duplicate')::boolean,
  true,
  'exact recommendation retry is deterministic'
);
select is(
  (select privacy_safe_metadata->>'qualitative_match' from public.user_place_interactions
    where idempotency_key like '10000000-0000-4000-8000-000000000111:%'),
  'strong',
  'the trusted function stores only the bounded metadata projection'
);
select throws_ok(
  $$select public.record_recommendation_event(
    'bad-event','discovery_shared','vno-004','10000000-0000-4000-8000-000000000111',
    'quiet',1,'vilnius-rank-v1.1',false,'strong',array['lens_trait_fit'])$$,
  '22023','Invalid recommendation event','unsupported analytics events are rejected'
);
select throws_ok(
  $$select public.collection_command(
    '10000000-0000-4000-8000-000000000112','create',
    '{"title":"Bounded collection","description":"Valid copy","visibility":"private","unexpected":"stored attack"}'::jsonb)$$,
  '22023','Unsupported collection payload','extra collection keys are rejected'
);
select throws_ok(
  $$select public.route_command(
    '10000000-0000-4000-8000-000000000113','create',
    jsonb_build_object('title','Bounded route','summary',repeat('x',17000),'mode','walk'))$$,
  '22023','Invalid route command','oversized route payloads are rejected before storage'
);

reset role;
select lives_ok(
  $$select private.prepare_account_deletion('10000000-0000-4000-8000-000000000101');
    delete from auth.users where id='10000000-0000-4000-8000-000000000101'$$,
  'operator preparation allows the target Auth identity to be deleted'
);
select is(
  (select count(*) from public.profiles where id='10000000-0000-4000-8000-000000000101'),
  0::bigint,
  'account deletion removes the profile root'
);
select is(
  (select count(*) from public.user_place_interactions where user_id='10000000-0000-4000-8000-000000000101'),
  0::bigint,
  'account preparation removes non-cascading interaction evidence'
);

select * from finish();
rollback;
