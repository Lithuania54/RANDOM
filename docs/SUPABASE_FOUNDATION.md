# Supabase Foundation

## Scope and verified runtime

Stage 5 establishes a local-first persistence and authorization foundation without adding authentication UI, real ranking, community features, or a production data switch. Verification ran on Windows with Docker CLI 29.2.1, Docker Engine 29.7.2, project-local Supabase CLI 2.116.0, PostgreSQL 17.6, and PostGIS 3.3.7. No cloud Supabase project is required or linked.

Docker Desktop must be running. From the repository root:

```powershell
corepack enable
pnpm install --frozen-lockfile
pnpm db:start
pnpm db:reset
pnpm db:test
```

The local stack is development-only and must not be exposed publicly. `supabase/config.toml` disables automatic table exposure and unused local services; `public` and Supabase-managed `graphql_public` are the only Data API schemas.

## Schema organization

- `public`: intentionally exposed product relations, all with explicit grants and RLS.
- `private`: canonical/source links and external source records. Client roles have neither schema usage nor table privileges.
- `ingest`: the 36-row seed audit queue. It is not Data API exposed.
- `extensions`: PostGIS and local pgTAP support only; application entities do not live here.

The 23 Stage 5 tables comprise 20 public product tables, `private.place_sources`, `private.place_source_links`, and `ingest.seed_place_candidates`. `public.profile_settings` separates locale/onboarding state from the public `profiles` projection. Opening-hour exceptions and category-specific review dimensions remain structural foundations because their detailed semantics are still deferred in `DATA_MODEL.md`.

## Migrations

Forward-only migrations under `supabase/migrations/` apply in this order:

1. `20260901000100_extensions_and_schemas.sql`
2. `20260901000200_identity_and_traits.sql`
3. `20260901000300_places_and_provenance.sql`
4. `20260901000400_time_routes_and_collections.sql`
5. `20260901000500_community_and_behavior.sql`
6. `20260901000600_indexes_and_spatial_rpcs.sql`

PostGIS is installed in `extensions`. Canonical location is `extensions.geography(Point,4326)` with longitude first. `places_location_gist` covers general geography access; the partial `places_discoverable_location_gist` covers published, approved, verified, non-permanently-closed candidates. Events, route paths, and route points have appropriate GiST indexes. Time, workflow, and ownership access paths have supporting B-tree/GiST indexes.

## Canonical, source, and submission boundaries

`public.places` owns stable canonical UUIDs, product keys/slugs, editorial fields, authoritative geography, lifecycle state, and provenance class. Provider records live separately in `private.place_sources`; historical links in `private.place_source_links` preserve provider IDs, URLs, attribution/license, release, observation/import times, content hashes, and match evidence. External records can therefore be replaced without changing canonical place IDs.

`public.submissions.proposed_fields` and `proposed_location` describe proposals only. Normal users cannot update workflow/moderation columns or write canonical places. Trusted service moderation is separately privileged and tested.

## Deterministic seed and rights

`pnpm db:seed:generate` derives `supabase/seed.sql` from the audited TypeScript fixtures. `pnpm db:seed:check` detects drift. Stable UUID namespaces retain every `vno-###` mapping.

- 26 `verified` records become approved, published canonical places.
- 8 `needs_review` and 2 `unverified` records remain only in `ingest`; spatial RPCs cannot return them.
- All 36 candidates retain two source records (72 total); only verified candidates receive canonical links (52 total).
- Every published seed has photo path, author/source, license, source URL, alt text, focal point, and exact-place state.
- Trait presence is imported as a traceable binary value with null confidence; no ratings, visits, saves, contributors, or popularity data are invented.

Two consecutive `pnpm db:reset` runs reproduced 26 places and passed the same 59 pgTAP assertions. Seed and generated-type SHA-256 hashes remained unchanged.

## Spatial RPC boundary and evidence

Both functions return a bounded compact DTO containing display fields, coordinates, safe provenance, traits, and one approved photo—not review/source payloads or a match score:

```text
discoveries_near(p_longitude, p_latitude, p_radius_m = 5000, p_result_limit = 40)
discoveries_in_view(p_west, p_south, p_east, p_north, p_result_limit = 100)
```

Limits are capped at 100/200, radius at 50 km, and viewport spans at one degree. Both enforce publication, moderation, verification, and operating status. They are `security definer` only because they project three reviewed provenance fields from private source tables; each has `search_path = ''`, schema-qualified objects, no dynamic SQL, revoked public execution, and explicit `anon`/`authenticated`/`service_role` execution grants.

`artifacts/stage-5/spatial-explain.txt` records `EXPLAIN (ANALYZE, BUFFERS)`. PostgreSQL reports the RPC calls as opaque function scans (10.138 ms nearby; 2.028 ms viewport on 26 rows). The equivalent inner queries, with sequential scans disabled to demonstrate the indexed path on this intentionally tiny corpus, both use `places_discoverable_location_gist`: 0.162 ms nearby and 0.070 ms viewport. Re-profile natural planner choices after production-scale data exists; no large-scale latency claim is made.

## RLS, privileges, and tests

`supabase/tests/` covers 59 database assertions:

- anonymous: reads only published product projections and executes bounded RPCs; cannot read preferences, source, or ingest data; has no writes;
- authenticated owner: reads/writes only own settings, preferences, interactions, drafts, reviews, votes, and report workflow permitted by grants/policies;
- other authenticated user: cannot read or mutate owner-private rows;
- trusted service: reads private provenance and performs intended moderation transitions while service credentials remain outside browser modules.

Test users are inserted inside a pgTAP transaction and rolled back. `pnpm db:lint` checks only application-owned schemas because PostGIS ships extension functions that produce unrelated `plpgsql_check` findings.

## Generated types and repository adapter

`src/lib/supabase/database.types.ts` is generated by:

```powershell
pnpm db:types
pnpm db:types:check
```

The product now reads through `DiscoveryRepository`. `FixtureDiscoveryRepository` remains the default. `SupabaseDiscoveryRepository` calls the same typed viewport contract through a server-only, publishable-key PostgREST boundary; React and Mapbox import neither Supabase configuration nor database rows. `pnpm db:parity` exercised the local Data API as `anon` and proved exact Stage 4 parity for 26 stable IDs, names, coordinates, categories, sources, traits, and photo rights metadata.

For a controlled local proof only, set `DISCOVERY_REPOSITORY=supabase`, `SUPABASE_URL`, and `SUPABASE_PUBLISHABLE_KEY` in the server process. The switch refuses `supabase` in production. No user-facing toggle exists and no secret/service key is accepted by browser code.

## Recovery and backup

The canonical local recovery procedure is `pnpm db:reset`: it destroys local data, replays migrations, and reapplies the deterministic seed. Regenerate and verify types afterward.

The following local data-only dump command was verified:

```powershell
pnpm supabase db dump --local --data-only --schema public --schema private --schema ingest --file local-stage5-data.sql
```

Restore such a dump only into an isolated database with the same migrations already applied; do not layer it over the deterministic seed. No cloud disaster-recovery drill was performed. Production point-in-time recovery, encrypted off-site backups, retention, and restore drills remain Stage 12 operational responsibilities.

## Known limitations and Stage 6 handoff

### Stage 9 local-host recovery — 2026-09-04

The host's Docker runtime socket fault was cleared by the user; engine 29.7.2 is healthy.
Windows then rejected the original `54322` bind because `54258–54357` is in its TCP
excluded-port list. The project now uses API `55321`, database `55322`, shadow `55320`,
Studio `55323`, and Mailpit `55324` (optional ports follow the same `553xx` convention).
The ignored `.env.local` API URL was updated; keys were preserved. The existing
`vilnius-discovery` database volume started from its backup; no database reset or volume
deletion occurred. The local-environment wrapper discovers these ports from CLI status.
The earlier Stage 5 environment evidence remains historical.

The corpus is deliberately small, natural planner choices may differ at scale, exception opening hours and review dimension catalogues remain unresolved, and the Supabase adapter still applies the accepted Stage 4 development-only ranking/presentation overlay. Stage 6 may add cookie-based SSR authentication and profile creation, but must not redesign Explore, expose source schemas, distribute service credentials, or start recommendation Stage 8.

References: [Supabase local development](https://supabase.com/docs/guides/local-development), [PostGIS](https://supabase.com/docs/guides/database/extensions/postgis), [RLS](https://supabase.com/docs/guides/database/postgres/row-level-security), [database testing](https://supabase.com/docs/guides/local-development/testing/overview), and [type generation](https://supabase.com/docs/guides/api/rest/generating-types).

## Stage 12 recovery and release evidence — 2026-09-08

Migrations `01300`–`01500` close protected raw DML, bound public commands/events, prevent profile
enumeration, and add an owner-only manual deletion preparation. All 23 public tables retain RLS;
current pgTAP includes explicit raw-access, actor, wrapper, quota, idempotency, and deletion tests.

An ACL-preserving full local dump was checksummed and restored into a uniquely named disposable
database without resetting `postgres`. Active/restored migration, content, Auth-domain, Saved,
RLS, PostGIS, and anonymous public-query invariants matched; profile enumeration stayed denied.
The disposable database and temporary artifacts were removed. Exact evidence, provider-backup
requirements, RPO/RTO, and restore cautions are in `OPERATIONS_RUNBOOK.md`.
