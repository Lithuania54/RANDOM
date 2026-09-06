begin;

create extension if not exists pgtap with schema extensions;
select plan(43);

insert into auth.users (id, email, raw_user_meta_data, raw_app_meta_data) values
  ('10000000-0000-4000-8000-000000000021', 'community-author@test.invalid', '{"display_name":"Community Author"}', '{}'::jsonb),
  ('10000000-0000-4000-8000-000000000022', 'community-voter@test.invalid', '{"display_name":"Community Voter"}', '{}'::jsonb),
  ('10000000-0000-4000-8000-000000000023', 'community-other@test.invalid', '{"display_name":"Community Other"}', '{}'::jsonb),
  ('10000000-0000-4000-8000-000000000024', 'community-moderator@test.invalid', '{"display_name":"Community Moderator"}', '{}'::jsonb);

insert into private.moderator_accounts (user_id, active)
values ('10000000-0000-4000-8000-000000000024', true);

select ok(not has_table_privilege('authenticated', 'public.submissions', 'insert')
  and not has_table_privilege('authenticated', 'public.reviews', 'insert')
  and not has_table_privilege('authenticated', 'public.reports', 'insert'),
  'community relations have no direct authenticated writes');
select ok(
  not has_column_privilege('authenticated', 'public.submissions', 'workflow_state', 'update')
  and not has_column_privilege('authenticated', 'public.reviews', 'moderation_state', 'update')
  and not has_column_privilege('authenticated', 'public.submission_votes', 'vote_type', 'update')
  and not has_column_privilege('authenticated', 'public.reports', 'state', 'update'),
  'inherited column UPDATE grants cannot bypass revoked community table writes');
select ok(not has_schema_privilege('authenticated', 'private', 'usage'),
  'community audit and moderator data remain private');
select ok(not has_function_privilege('anon', 'public.community_command(uuid,text,jsonb)', 'execute'),
  'anonymous cannot invoke community mutations');

set local role authenticated;
set local "request.jwt.claims" = '{"sub":"10000000-0000-4000-8000-000000000021","role":"authenticated"}';
select ok(not public.is_current_moderator(), 'author is not a moderator');
select throws_ok(
  $$update public.profiles set contributor_status='trusted' where id='10000000-0000-4000-8000-000000000021'$$,
  '42501', 'permission denied for table profiles', 'author cannot self-promote');
select throws_ok(
  $$insert into public.user_place_interactions(user_id,place_id,event_name,idempotency_key) select auth.uid(), id, 'review_submitted', 'forged-review-event' from public.places where stable_key='vno-001'$$,
  '42501', 'new row violates row-level security policy for table "user_place_interactions"', 'review event cannot be forged directly');

select lives_ok($$
  select set_config('test.community_submission_id',
    public.community_command('90000000-0000-4000-8000-000000000021','submission_save',
    '{"expected_revision":0,"submission_type":"new_place","target_place_id":null,"proposed_fields":{"name":"Community Test Place","category":"art","editorial_summary":"A complete editorial proposal with enough meaningful local context for moderation.","official_address":"Test g. 10, Vilnius"},"longitude":25.281,"latitude":54.681,"evidence":["https://example.org/community-source"],"reason":"A source-backed proposal for moderation only, never canonical publication.","base_updated_at":null,"submit":true}'::jsonb)->>'id', true)$$,
  'author submits a non-canonical new-place proposal');
select is((select count(*) from public.places where canonical_name='Community Test Place'), 0::bigint,
  'submission does not create canonical place');
select is((public.community_read('submission',current_setting('test.community_submission_id')::uuid,null)->>'state'), 'submitted',
  'new proposal enters submitted state');
select throws_ok(
  $$update public.submissions set workflow_state='accepted_for_curation' where id=current_setting('test.community_submission_id')::uuid$$,
  '42501', 'permission denied for table submissions', 'raw workflow update remains denied after table revoke');
select throws_ok($$
  update public.places set canonical_name='Forged canonical change' where stable_key='vno-001'$$,
  '42501', 'permission denied for table places', 'author cannot mutate canonical place');

set local "request.jwt.claims" = '{"sub":"10000000-0000-4000-8000-000000000022","role":"authenticated"}';
select is(public.community_read('submission',current_setting('test.community_submission_id')::uuid,null), null,
  'other user cannot read submitted proposal before it becomes an eligible vote item');
select throws_ok($$
  select public.community_command('90000000-0000-4000-8000-000000000022','moderate',
    jsonb_build_object('kind','submission','id',current_setting('test.community_submission_id')::uuid,'expected_revision',1,'action','begin_review','note','This is an unauthorized moderator attempt with a sufficiently long note.'))$$,
  '42501', 'Moderator authority required', 'normal user cannot invoke moderator command');

set local "request.jwt.claims" = '{"sub":"10000000-0000-4000-8000-000000000024","role":"authenticated"}';
select ok(public.is_current_moderator(), 'trusted moderator identity is separate from contributor status');
select lives_ok($$
  select public.community_command('90000000-0000-4000-8000-000000000024','moderate',
    jsonb_build_object('kind','submission','id',current_setting('test.community_submission_id')::uuid,'expected_revision',1,'action','begin_review','note','Evidence is ready for a deliberate moderation review.'))$$,
  'moderator begins review');
select is((public.community_read('submission',current_setting('test.community_submission_id')::uuid,null)->>'state'), 'under_review',
  'proposal enters under review');

set local "request.jwt.claims" = '{"sub":"10000000-0000-4000-8000-000000000021","role":"authenticated"}';
select throws_ok($$
  select public.community_command('90000000-0000-4000-8000-000000000025','vote',
    jsonb_build_object('submission_id',current_setting('test.community_submission_id')::uuid,'vote_type','support','expected_revision',2))$$,
  '42501', 'Submission is not eligible for a vote', 'author cannot self-confirm proposal');
select throws_ok(
  $$select public.community_command(null::uuid,'vote','{}'::jsonb)$$,
  '22023', 'Invalid community command', 'NULL command operation id is rejected before mutation');
select throws_ok(
  $$select public.community_command('90000000-0000-4000-8000-000000000025',null::text,'{}'::jsonb)$$,
  '22023', 'Invalid community command', 'NULL command name is rejected before mutation');
select throws_ok(
  $$select public.community_command('90000000-0000-4000-8000-000000000025','vote','null'::jsonb)$$,
  '22023', 'Invalid community command', 'non-object command payload is rejected before mutation');

set local "request.jwt.claims" = '{"sub":"10000000-0000-4000-8000-000000000022","role":"authenticated"}';
select lives_ok($$
  select public.community_command('90000000-0000-4000-8000-000000000026','vote',
    jsonb_build_object('submission_id',current_setting('test.community_submission_id')::uuid,'vote_type','support','expected_revision',2))$$,
  'another user can cast one evidence vote');
select is((public.community_read('submission',current_setting('test.community_submission_id')::uuid,null)->>'state'), 'under_review',
  'other user sees only the eligible under-review proposal projection');
select is((public.community_read('submission',current_setting('test.community_submission_id')::uuid,null)->>'support_count')::integer, 1, 'vote has one current row');
select lives_ok($$
  select public.community_command('90000000-0000-4000-8000-000000000027','vote',
    jsonb_build_object('submission_id',current_setting('test.community_submission_id')::uuid,'vote_type','challenge','expected_revision',2))$$,
  'voter can deliberately change current vote');
select is((public.community_read('submission',current_setting('test.community_submission_id')::uuid,null)->'my_vote'->>'vote_type'), 'challenge', 'vote change does not inflate count');

set local "request.jwt.claims" = '{"sub":"10000000-0000-4000-8000-000000000024","role":"authenticated"}';
select lives_ok($$
  select public.community_command('90000000-0000-4000-8000-000000000028','moderate',
    jsonb_build_object('kind','submission','id',current_setting('test.community_submission_id')::uuid,'expected_revision',2,'action','accept_for_curation','note','Evidence has been reviewed and is accepted for future editorial curation.'))$$,
  'moderator accepts proposal for curation without canonical application');
select is((public.community_read('submission',current_setting('test.community_submission_id')::uuid,null)->>'state'), 'accepted_for_curation',
  'accepted-for-curation is distinct from canonical application');
select throws_ok($$
  select public.community_command('90000000-0000-4000-8000-000000000029','moderate',
    jsonb_build_object('kind','submission','id',current_setting('test.community_submission_id')::uuid,'expected_revision',3,'action','accept_for_curation','note','Attempting a second terminal acceptance must be rejected by the state machine.'))$$,
  '22023', 'Invalid submission transition', 'accepted proposal cannot be accepted or applied twice');
select is((select count(*) from public.places where canonical_name='Community Test Place'), 0::bigint,
  'accepted proposal still has no canonical row');

set local "request.jwt.claims" = '{"sub":"10000000-0000-4000-8000-000000000021","role":"authenticated"}';
select lives_ok($$
  select set_config('test.community_review_id',
    public.community_command('90000000-0000-4000-8000-000000000030','review_save',
      jsonb_build_object('place_id',(select id from public.places where stable_key='vno-001'),'expected_revision',0,'overall_value',1,'body','A grounded account of this visit that is deliberately not a star rating.','visit_context','weekday afternoon','visited_on','2026-09-01','traits',jsonb_build_object('quiet',1,'atmospheric',0,'unexpected',-1)))->>'id', true)$$,
  'review save creates pending structured evidence');
select is((public.community_read('home',null,null)->'reviews'->0->>'state'), 'pending', 'review starts pending');
select is((select count(*) from public.user_place_interactions where event_name='review_submitted' and user_id=auth.uid()), 1::bigint,
  'successful review save emits one canonical review_submitted event');
select throws_ok($$
  insert into public.review_traits(review_id,dimension_key,value) values(current_setting('test.community_review_id')::uuid,'crowding',1)$$,
  '42501', 'permission denied for table review_traits', 'direct unsupported review dimensions are denied');

set local "request.jwt.claims" = '{"sub":"10000000-0000-4000-8000-000000000024","role":"authenticated"}';
select lives_ok($$
  select public.community_command('90000000-0000-4000-8000-000000000031','moderate',
    jsonb_build_object('kind','review','id',current_setting('test.community_review_id')::uuid,'expected_revision',1,'action','publish','note','The review is sufficiently specific and appropriate for restrained community context.'))$$,
  'moderator publishes review');

set local "request.jwt.claims" = '{"sub":"10000000-0000-4000-8000-000000000022","role":"authenticated"}';
select lives_ok($$
  select public.community_command('90000000-0000-4000-8000-000000000032','report_create',
    jsonb_build_object('target_type','review','target_id',current_setting('test.community_review_id')::uuid,'reason','incorrect','details','A report is private evidence for the moderation queue.'))$$,
  'reporter can report a published review');
select is((select public.community_read('home',null,null)->'reports'->0 ? 'resolution_note'), false,
  'reporter home projection never leaks moderator resolution notes');

set local "request.jwt.claims" = '{"sub":"10000000-0000-4000-8000-000000000023","role":"authenticated"}';
select is(jsonb_array_length(public.community_read('home',null,null)->'reports'), 0, 'other user cannot read reporter report');
select throws_ok($$select * from private.community_audit$$, '42501', 'permission denied for schema private', 'community audit history is private');
select throws_ok($$delete from private.community_audit$$, '42501', 'permission denied for schema private', 'community audit history is append-only to normal users');

reset role;
select throws_ok($$update private.community_audit set note='rewritten'$$,
  '42501', 'Community audit history is append-only', 'database owner path cannot rewrite audit history');
select throws_ok($$delete from private.community_audit$$,
  '42501', 'Community audit history is append-only', 'database owner path cannot delete audit history');
select throws_ok($$truncate private.community_audit$$,
  '42501', 'Community audit history is append-only', 'database owner path cannot truncate audit history');

select * from finish();
rollback;
