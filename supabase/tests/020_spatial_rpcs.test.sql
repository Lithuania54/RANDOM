begin;

create extension if not exists pgtap with schema extensions;
select plan(15);

select ok(
  (select count(*) from public.discoveries_near(25.2866, 54.6872, 15000, 100)) > 0,
  'nearby RPC returns Vilnius candidates'
);
select is(
  (select count(*) from public.discoveries_near(25.2866, 54.6872, 50000, 3)),
  3::bigint,
  'nearby RPC enforces its requested limit'
);
select ok(
  not exists (
    select 1 from public.discoveries_near(25.2866, 54.6872, 5000, 100)
    where distance_m > 5000
  ),
  'nearby RPC respects the radius'
);
select ok(
  not exists (
    select 1
    from (
      select distance_m, lag(distance_m) over () as previous_distance
      from public.discoveries_near(25.2866, 54.6872, 50000, 100)
    ) ordered
    where previous_distance > distance_m
  ),
  'nearby RPC is distance ordered'
);
select is(
  (select id from public.discoveries_near(25.2774967, 54.6793497, 100, 1)),
  'vno-002',
  'longitude/latitude ordering returns MO Museum at its audited point'
);

select ok(
  (select count(*) from public.discoveries_in_view(25.20, 54.64, 25.41, 54.76, 200)) > 0,
  'viewport RPC returns Vilnius candidates'
);
select ok(
  not exists (
    select 1 from public.discoveries_in_view(25.20, 54.64, 25.41, 54.76, 200)
    where longitude < 25.20 or longitude > 25.41 or latitude < 54.64 or latitude > 54.76
  ),
  'viewport RPC respects all four bounds'
);
select is(
  (select count(*) from public.discoveries_in_view(25.20, 54.64, 25.41, 54.76, 5)),
  5::bigint,
  'viewport RPC enforces its requested limit'
);
select ok(
  not exists (
    select 1
    from public.discoveries_in_view(25.05, 54.55, 25.50, 54.85, 200) as result
    join ingest.seed_place_candidates as candidate on candidate.stable_seed_id = result.id
    where candidate.audit_status <> 'verified'
  ),
  'spatial RPCs do not leak blocked audit candidates'
);

insert into public.places (
  id, stable_key, slug, canonical_name, editorial_summary, location, category,
  neighborhood, official_address, price_context, time_context, provenance_class,
  verification_status, publication_state, moderation_state
) values (
  '59999999-0000-4000-8000-000000000001', 'test-draft', 'test-draft',
  'Test draft', 'Database-only unpublished test record for RPC filtering.',
  extensions.st_setsrid(extensions.st_makepoint(25.2866, 54.6872), 4326)::extensions.geography,
  'culture', 'Test', 'Test address', 'verify', 'anytime', 'curated',
  'needs_review', 'draft', 'pending'
);
select is(
  (select count(*) from public.discoveries_near(25.2866, 54.6872, 100, 100) where id = 'test-draft'),
  0::bigint,
  'unpublished and unapproved records never leak through nearby RPC'
);

select throws_ok(
  $$select * from public.discoveries_near(181, 54.68, 1000, 10)$$,
  '22023',
  'longitude must be between -180 and 180',
  'nearby RPC rejects invalid longitude'
);
select throws_ok(
  $$select * from public.discoveries_near(25.28, 54.68, 50001, 10)$$,
  '22023',
  'radius_m must be between 50 and 50000',
  'nearby RPC rejects oversized radius'
);
select throws_ok(
  $$select * from public.discoveries_in_view(25.4, 54.6, 25.2, 54.8, 10)$$,
  '22023',
  'west/east bounds are invalid',
  'viewport RPC rejects reversed bounds'
);
select throws_ok(
  $$select * from public.discoveries_in_view(20, 54.6, 22, 54.8, 10)$$,
  '22023',
  'viewport span may not exceed one degree',
  'viewport RPC rejects oversized spans'
);
select throws_ok(
  $$select * from public.discoveries_in_view(25.2, 54.6, 25.4, 54.8, 201)$$,
  '22023',
  'result_limit must be between 1 and 200',
  'viewport RPC rejects oversized result limits'
);

select * from finish();
rollback;
