begin;

create extension if not exists pgtap with schema extensions;
select plan(21);

select ok(
  exists (select 1 from pg_extension where extname = 'postgis'),
  'PostGIS is enabled'
);
select has_schema('public', 'public schema exists');
select has_schema('private', 'private schema exists');
select has_schema('ingest', 'ingest schema exists');

select ok(
  not exists (
    select required.name
    from unnest(array[
      'profiles', 'trait_definitions', 'user_preferences', 'places', 'place_traits',
      'place_tags', 'place_photos', 'opening_periods', 'events', 'collections',
      'collection_places', 'routes', 'route_points', 'reviews', 'review_traits',
      'user_place_interactions', 'submissions', 'submission_votes', 'reports'
    ]) as required(name)
    where to_regclass('public.' || required.name) is null
  ),
  'all required exposed product tables exist'
);
select has_table('private', 'place_sources', 'private source records exist');
select has_table('private', 'place_source_links', 'private source links exist');
select has_table('ingest', 'seed_place_candidates', 'ingest audit candidates exist');

select ok(
  to_regclass('public.places_location_gist') is not null
    and to_regclass('public.places_discoverable_location_gist') is not null,
  'canonical place GiST indexes exist'
);
select ok(
  exists (
    select 1 from pg_indexes
    where schemaname = 'public'
      and indexname = 'events_venue_location_gist'
      and indexdef ilike '%using gist%'
  ),
  'event spatial GiST index exists'
);
select has_function(
  'public',
  'discoveries_near',
  array['double precision', 'double precision', 'integer', 'integer'],
  'discoveries_near RPC exists'
);
select has_function(
  'public',
  'discoveries_in_view',
  array['double precision', 'double precision', 'double precision', 'double precision', 'integer'],
  'discoveries_in_view RPC exists'
);

select is((select count(*) from public.places), 26::bigint, 'exactly 26 verified canonical places are seeded');
select is((select count(*) from ingest.seed_place_candidates), 36::bigint, 'all 36 audit candidates are preserved');
select is(
  (select count(*) from ingest.seed_place_candidates where audit_status = 'needs_review'),
  8::bigint,
  'eight needs-review records remain blocked'
);
select is(
  (select count(*) from ingest.seed_place_candidates where audit_status = 'unverified'),
  2::bigint,
  'two unverified records remain blocked'
);
select is(
  (
    select count(*)
    from ingest.seed_place_candidates as candidate
    join public.places as place on place.id = candidate.canonical_place_id
    where candidate.audit_status <> 'verified' or place.publication_state <> 'published'
  ),
  0::bigint,
  'blocked candidates never map to published canonical places'
);
select is((select count(*) from private.place_sources), 72::bigint, 'two source records are preserved per audit candidate');
select is((select count(*) from private.place_source_links), 52::bigint, 'verified places retain two source links each');
select is((select count(*) from public.place_photos), 26::bigint, 'every published seed has rights metadata');
select is((select count(*) from public.trait_definitions), 13::bigint, 'the accepted trait vocabulary is seeded without expansion');

select * from finish();
rollback;
