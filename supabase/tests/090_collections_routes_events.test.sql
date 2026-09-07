begin;

create extension if not exists pgtap with schema extensions;
select plan(40);

select has_column('public','collections','provenance_kind','collections retain provenance');
select has_column('public','collections','revision','collections use optimistic revision');
select has_column('public','routes','estimate_note','routes disclose authored estimates');
select has_column('public','route_points','label','geographic stops carry a bounded label');
select has_column('public','events','event_state','events retain an explicit lifecycle state');
select ok(not has_table_privilege('authenticated','public.collections','insert')
  and not has_table_privilege('authenticated','public.collection_places','update')
  and not has_table_privilege('authenticated','public.routes','insert')
  and not has_table_privilege('authenticated','public.events','insert'),
  'ordinary clients have no direct Stage 11 writes');
select ok(not has_function_privilege('anon','public.collection_command(uuid,text,jsonb)','execute')
  and not has_function_privilege('anon','public.route_command(uuid,text,jsonb)','execute'),
  'anonymous callers cannot issue private commands');
select ok(not has_table_privilege('authenticated','private.collection_operations','select')
  and not has_table_privilege('authenticated','private.route_operations','select'),
  'operation ledgers stay private');

select is((public.collection_read('detail',null::uuid,'four-versions-of-vilnius-collection')->>'curator_label'),
  'Vilnius Discovery editorial','editorial collection is publicly attributed');
select is(jsonb_array_length(public.collection_read('detail',null::uuid,'four-versions-of-vilnius-collection')->'places'),4,
  'editorial collection has four canonical places');
select is((public.route_read(null::uuid,'four-versions-of-vilnius')->>'path_semantics'),'story_connector',
  'seeded route does not claim navigation geometry');
select is(jsonb_array_length(public.route_read(null::uuid,'four-versions-of-vilnius')->'points'),4,
  'seeded route preserves four ordered canonical stops');
select is((public.route_read(null::uuid,'four-versions-of-vilnius')->>'expected_duration_minutes')::integer,210,
  'seeded route preserves an authored duration label');
select is((select slug from public.events where id='93000000-0000-4000-8000-000000000001'),
  'swedbank-vilnius-marathon-2026','verified event uses a durable public slug');
select is((select starts_at from public.events where id='93000000-0000-4000-8000-000000000001'),
  '2026-09-13T03:30:00Z'::timestamptz,'Vilnius DST instance stores the correct UTC start');
select is((select ends_at from public.events where id='93000000-0000-4000-8000-000000000001'),
  '2026-09-13T15:00:00Z'::timestamptz,'Vilnius DST instance stores the correct UTC end');

insert into auth.users(id,email,raw_user_meta_data,raw_app_meta_data) values
  ('10000000-0000-4000-8000-000000000091','stage11-owner@test.invalid','{"display_name":"Stage Eleven Owner"}','{}'),
  ('10000000-0000-4000-8000-000000000092','stage11-other@test.invalid','{"display_name":"Stage Eleven Other"}','{}');

set local role authenticated;
set local "request.jwt.claims"='{"sub":"10000000-0000-4000-8000-000000000091","role":"authenticated"}';
select lives_ok($$
  select set_config('test.stage11_collection', public.collection_command(
    '90000000-0000-4000-8000-000000000091','create',
    '{"title":"A practical Vilnius afternoon","description":"A private, ordered set of actual canonical places.","cover_treatment":"atlas","visibility":"private"}'::jsonb)->>'id',true)
$$,'owner can create a member collection through the command');
select is((public.collection_command('90000000-0000-4000-8000-000000000091','create',
  '{"title":"A practical Vilnius afternoon","description":"A private, ordered set of actual canonical places.","cover_treatment":"atlas","visibility":"private"}'::jsonb)->>'duplicate')::boolean,true,
  'exact collection retry is idempotent');
select lives_ok($$
  select public.collection_command('90000000-0000-4000-8000-000000000092','add',jsonb_build_object(
    'collection_id',current_setting('test.stage11_collection'),'expected_revision',1,'place_key','vno-004','note','Start here.'))
$$,'owner can add a visible canonical place by stable key');
select lives_ok($$
  select public.collection_command('90000000-0000-4000-8000-000000000093','add',jsonb_build_object(
    'collection_id',current_setting('test.stage11_collection'),'expected_revision',2,'place_key','vno-010'))
$$,'owner can add a second canonical place');
select lives_ok($$
  select public.collection_command('90000000-0000-4000-8000-000000000094','reorder',jsonb_build_object(
    'collection_id',current_setting('test.stage11_collection'),'expected_revision',3,'place_keys',jsonb_build_array('vno-010','vno-004')))
$$,'exact collection membership can be reordered deterministically');
select is((public.collection_read('detail',current_setting('test.stage11_collection')::uuid,null)->'places'->0->>'stable_key'),
  'vno-010','reordered member collection has stable contiguous order');
select throws_ok($$
  select public.collection_command('90000000-0000-4000-8000-000000000095','reorder',jsonb_build_object(
    'collection_id',current_setting('test.stage11_collection'),'expected_revision',4,'place_keys',jsonb_build_array('vno-010')))
$$,'22023','Reorder requires exact membership','partial collection reorder is rejected');
select throws_ok($$insert into public.collections(owner_id,provenance_kind,title,slug) values(auth.uid(),'member','Forged','forged')$$,
  '42501','permission denied for table collections','raw collection create remains denied');
select lives_ok($$
  select set_config('test.stage11_route',public.route_command('90000000-0000-4000-8000-000000000097','create',
    '{"title":"Private route draft","summary":"A private authored route used only to prove ordered foundation behaviour.","mode":"walk"}'::jsonb)->>'id',true)
$$,'owner can create a private member route through the command');
select lives_ok($$
  select public.route_command('90000000-0000-4000-8000-000000000098','path',jsonb_build_object(
    'route_id',current_setting('test.stage11_route'),'expected_revision',1,
    'path_coordinates',jsonb_build_array(jsonb_build_array(25.28,54.68),jsonb_build_array(25.29,54.69))))
$$,'owner can store a bounded authored path through the retry-safe command');
select is((public.route_read(current_setting('test.stage11_route')::uuid,null)->>'path_semantics'),'authored_path',
  'route read distinguishes an authored path from a story connector');
select is((public.route_command('90000000-0000-4000-8000-000000000098','path',jsonb_build_object(
  'route_id',current_setting('test.stage11_route'),'expected_revision',1,
  'path_coordinates',jsonb_build_array(jsonb_build_array(25.28,54.68),jsonb_build_array(25.29,54.69))))->>'duplicate')::boolean,true,
  'exact authored path retry is idempotent');

set local "request.jwt.claims"='{"sub":"10000000-0000-4000-8000-000000000092","role":"authenticated"}';
select is(public.collection_read('detail',current_setting('test.stage11_collection')::uuid,null),null,
  'other member cannot read a private collection or its children');
select throws_ok($$
  select public.collection_command('90000000-0000-4000-8000-000000000096','archive',jsonb_build_object(
    'collection_id',current_setting('test.stage11_collection'),'expected_revision',4))
$$,'P0002','Collection unavailable','other member cannot mutate owner collection');

reset role;
select throws_ok($$
  insert into public.route_points(route_id,position,place_id,location) values(
    '92000000-0000-4000-8000-000000000001',20,
    (select id from public.places where stable_key='vno-004'),
    extensions.st_setsrid(extensions.st_makepoint(25.2,54.7),4326)::extensions.geography)
$$,'23514',null,'linked route point cannot carry a competing coordinate');
select throws_ok($$
  insert into public.route_points(route_id,position,location,label) values(
    '92000000-0000-4000-8000-000000000001',20,
    extensions.st_setsrid(extensions.st_makepoint(24.2,54.7),4326)::extensions.geography,'Outside Vilnius')
$$,'22023','Geographic stop must be in Vilnius','geographic route stop is bounded to Vilnius');
select throws_ok($$
  update public.routes set slug='changed-route-slug' where id='92000000-0000-4000-8000-000000000001'
$$,'42501','Route identity is immutable','route public identifier cannot drift');
select throws_ok($$
  update public.events set slug='changed-event-slug' where id='93000000-0000-4000-8000-000000000001'
$$,'42501','Event slug is immutable','event public identifier cannot drift');
select ok(not private.community_https_url_valid('https://user:pass@example.com/path')
  and not private.community_https_url_valid('https://example.com:8443/path')
  and not private.community_https_url_valid('https://127.0.0.1/path')
  and not private.community_https_url_valid('https://localhost/path'),
  'event URL validator rejects credentials, ports, IPs, and local hosts');
select throws_ok($$
  insert into public.events(slug,title,summary,starts_at,ends_at,venue_location,time_zone,source_url,source_kind,source_observed_at)
  values('invalid-zone','Invalid timezone event','A sufficiently detailed source-backed calendar instance for validation testing.','2026-10-01T10:00:00Z','2026-10-01T11:00:00Z',extensions.st_setsrid(extensions.st_makepoint(25.2877,54.6859),4326)::extensions.geography,'UTC','https://example.org/events','editorial','2026-09-06T00:00:00Z')
$$,'22023','Event timezone must be an IANA timezone','non-regional timezone aliases are rejected');
select throws_ok($$
  insert into public.events(slug,title,summary,starts_at,ends_at,venue_location,time_zone,source_url,source_kind,source_observed_at)
  values('invalid-source','Invalid source event','A sufficiently detailed source-backed calendar instance for validation testing.','2026-10-01T10:00:00Z','2026-10-01T11:00:00Z',extensions.st_setsrid(extensions.st_makepoint(25.2877,54.6859),4326)::extensions.geography,'Europe/Vilnius','https://user:pass@example.org/events','editorial','2026-09-06T00:00:00Z')
$$,'23514',null,'credential-bearing event source URL is rejected');
select throws_ok($$
  insert into public.events(slug,title,summary,starts_at,ends_at,venue_location,time_zone,source_url,source_kind,source_observed_at)
  values('too-long-event','Too long event','A sufficiently detailed source-backed calendar instance for validation testing.','2026-10-01T10:00:00Z','2026-11-02T10:00:01Z',extensions.st_setsrid(extensions.st_makepoint(25.2877,54.6859),4326)::extensions.geography,'Europe/Vilnius','https://example.org/events','editorial','2026-09-06T00:00:00Z')
$$,'23514',null,'event instances cannot exceed thirty-one days');

set local role anon;
select is((select count(*)::integer from public.events where slug='swedbank-vilnius-marathon-2026'),1,
  'anonymous readers can see the approved published verified event');
reset role;
insert into public.events(slug,title,summary,starts_at,ends_at,venue_location,time_zone,source_url,source_kind,source_observed_at,publication_state,moderation_state)
values('unpublished-stage11-event','Unpublished Stage Eleven Event','A sufficiently detailed source-backed calendar instance which must not be public.','2026-10-01T10:00:00Z','2026-10-01T11:00:00Z',extensions.st_setsrid(extensions.st_makepoint(25.2877,54.6859),4326)::extensions.geography,'Europe/Vilnius','https://example.org/events','editorial','2026-09-06T00:00:00Z','draft','pending');
set local role anon;
select is((select count(*)::integer from public.events where slug='unpublished-stage11-event'),0,
  'anonymous readers cannot see unpublished events');

select * from finish();
rollback;
