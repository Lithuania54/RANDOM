# Architecture

## Recommendation

Build a **Next.js modular monolith** deployed to Vercel, with Supabase providing PostgreSQL/PostGIS, Auth, and Storage. Keep map rendering in one isolated client-side module; keep ranking, authorization, ingestion, and writes on the server/database boundary. Do not introduce microservices, queues, vector search, or a client state framework until a measured need appears.

The stack is appropriate for V1. Its main uncertainty is not CRUD scale; it is whether Mapbox Standard can deliver the intended Pocket World art direction at acceptable mobile cost. Resolve that with a bounded technical spike before committing production composition.

## Repository findings

The repository began as a bare Git worktree with no application scaffold. Stage 2 now contains a pinned Next.js 16.3.3/React 19 modular shell, strict TypeScript, pnpm lockfile, lint/format/test configuration, 36 validated Vilnius draft fixtures, and automated unit/integration coverage. The Stage 1 `design-lab/` remains isolated evidence; production code lives under `src/` and does not import it.

Stage 3 adds only pinned `mapbox-gl@3.29.0`; no React map wrapper, Supabase, authentication, PostGIS, Spline, state library, Tailwind, or broad motion package is installed. `ExploreExperience` remains the application client island, with a smaller dynamically loaded Mapbox boundary below `WorldScene`; pages and layouts remain Server Components.

Stage 5 adds pinned project-local Supabase tooling, PostgreSQL 17/PostGIS migrations, generated schema types, RLS/privilege tests, and a server-only repository boundary. `/explore` now asks `DiscoveryRepository` for initial data but still selects `FixtureDiscoveryRepository` by default. A development-only environment switch can exercise `SupabaseDiscoveryRepository`; React and the persistent Mapbox adapter remain unchanged and never import database credentials or raw rows.

Stage 6 adds pinned Supabase JavaScript/SSR clients and raises the supported Node.js runtime to 22+. Request-scoped server clients, a narrow Next.js 16 `proxy.ts`, and cookie-based PKCE sessions provide server-rendered account state. Anonymous Explore remains fixture-default; authentication is isolated under `src/features/auth/` and does not move identity into the Mapbox client island.

## System shape

```text
Browser
  ├─ Server-rendered editorial shell and non-map discovery list
  └─ ExploreExperience: semantic product state
       └─ WorldScene → MapboxSpatialSurface → MapboxAdapter
             │
Next.js modular monolith (Node.js runtime)
  ├─ Server Components: initial reads and editorial pages
  ├─ Server Actions: authenticated product mutations
  ├─ Route Handlers: client viewport queries, webhooks, external APIs
  └─ Domain modules: discovery, ranking, community, collections
             │
Supabase
  ├─ PostgreSQL + PostGIS: canonical domain data and spatial queries
  ├─ Auth + RLS: identity and row-level authorization
  └─ Storage: moderated place/user media
             │
Source adapters (offline/admin ingest)
  ├─ Curated Vilnius seed data
  ├─ Overture Places candidates
  └─ OSM/open geographic enrichment
```

## Repository structure

The current Stage 3 slice uses only folders with implemented responsibilities; later folders remain conceptual until their milestone:

```text
src/
  app/
    (product)/
      explore/
      account/          # Minimal server-authorized identity surface
      contribute/       # Protected Stage 6 authorization proof only
    (auth)/             # Signup, signin, recovery, callback/error routes
  features/
    world/             # Direct Mapbox adapter, surface, study lab, Beacons
    discoveries/       # Domain contract and world/list/detail/mobile UI
    recommendations/   # Lens definitions and deterministic mock ranking
  styles/
  data/seed/
tests/
  unit/
  integration/
docs/
design-lab/            # Stage 1 evidence; excluded from production tooling
artifacts/stage-2/     # Stage 2 visual QA evidence
docs/MAPBOX_SPIKE.md    # Stage 3 evidence, blocker, and acceptance matrix
supabase/               # Local config, forward-only migrations, seed, pgTAP tests
src/lib/supabase/       # Generated types and minimal server RPC boundary
docs/SUPABASE_FOUNDATION.md # Stage 5 setup, security, query, and recovery evidence
docs/AUTHENTICATION.md  # Stage 6 session, profile, email, RLS, and test evidence
```

Use route groups for marketing, authentication, and product shells. A future intercepting route can present `discoveries/[slug]` as an overlay from Explore while preserving a standalone, linkable detail page; validate this in the shell prototype before adopting it.

## Rendering and data boundaries

Next.js pages and layouts remain Server Components by default. They fetch initial discovery/editorial data directly from server modules, avoiding an internal HTTP round trip. Client Components are limited to Mapbox, gestures, local interaction state, and browser APIs. UI mutations such as save/unsave use Server Actions; viewport/lens reads from the client use a typed Route Handler or Supabase RPC. Webhooks and future external clients use Route Handlers.

Use the Node.js runtime by default. Mapbox GL JS is browser-only, so `MapboxSpatialSurface` is a small `'use client'` boundary dynamically imported with SSR disabled. The `MapboxAdapter` instance lives in a ref, initializes the map once, and removes it on final unmount. It stays mounted across lens, detail, selection, and list state so camera continuity is retained and another billable map load is not created.

### Stage 2 implemented boundary

`/explore` is a Server Component that validates `lens`, `selected`, and `view` query parameters before passing serializable fixtures into the single `ExploreExperience` client island. Lens and selection changes use URL state through `router.replace`; session save and directions are explicit non-persistent placeholders. `WorldScene` owns the spatial-surface contract, allowing the Stage 3 Mapbox adapter to replace `Stage2SpatialSurface` without moving ranking or editorial state into the renderer.

The Stage 2 ranker is dependency-free, deterministic, and explicitly named `rankMockDiscoveries`. It produces nine development-only items and evidence-backed demo reasons from validated fixture traits. It is not the V1 ranking implementation described in `RECOMMENDATION_ENGINE.md`.

### Stage 3 implemented boundary

`WorldScene → MapboxSpatialSurface → MapboxAdapter` is implemented directly without a wrapper. React owns lens, selection, study settings, list/detail state, and accessible Beacon presentation. The adapter owns Mapbox configuration, camera, fog, terrain, GeoJSON, markers, geolocation, resize, events, metrics, and teardown. The existing Beacon is mounted into adapter-created marker hosts with React portals; the parallel GeoJSON echo layer proves the high-volume path without duplicating product state.

The code and fallback QA are verified, but live Standard rendering is blocked because `.env.local` has no `NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN`. Candidate B is a provisional startup configuration, not an accepted visual winner. See `docs/MAPBOX_SPIKE.md` for the required token-backed evidence matrix.

Authenticated routes must not use shared ISR responses that can refresh or cache session cookies. Create Supabase clients per request, use cookie-based SSR auth, and keep service-role credentials server-only.

### Stage 4 mobile interaction boundary

`ExploreExperience` remains the sole client coordinator. It separates `activeDiscoveryId` (the preview shared by the rail, Beacon, and gentle camera reframe) from `selectedId` (an opened detail). That avoids two competing recommendation sources. `MobileDiscoveryRail` uses native horizontal scrolling and scroll snap; it emits an active candidate only after a request-animation-frame boundary. `SelectedDiscovery` owns a three-state semantic sheet (`peek`, `partial`, `full`) and applies drag pixels only to a CSS variable during the gesture, committing React state once on release.

The Mapbox instance is still initialized only for the token/container lifetime. Rail changes call `MapboxAdapter.framePreview`—a small center-only reframe—while selection uses the existing padded detail camera. Journey state, selection, and rail changes therefore do not remount the surface. URL query state remains lens, selected discovery, view, Journey mode, and lighting. The native history entry carries only the non-shareable sheet state, so Back returns full → partial → prior place/browse without putting transient pixels in the URL. Found stops and saves remain local session state.

### Stage 6 identity boundary

`src/lib/supabase/server.ts` creates one cookie-aware Supabase client per request; authorization uses verified claims and database RLS, never a browser-supplied user ID. `src/proxy.ts` refreshes sessions only on Explore, account, contribution, and authentication paths, copying changed cookies to both request and response. Authenticated routes are dynamic and emit private, no-store responses. Server Actions own password mutations, route handlers exchange PKCE codes, and the browser client is limited to auth lifecycle synchronization and sign-out.

The database owns the user/profile invariant through an idempotent `auth.users` trigger. This keeps signup transactional and prevents browser metadata from setting contributor or onboarding status. See `AUTHENTICATION.md` for exact flows and evidence.

## Map architecture

### Pocket World spike

The spike pins Mapbox GL JS 3.29.0 and uses `mapbox://styles/mapbox/standard`. Its lab exposes three camera treatments; pitch 30/45/55/65/75; bearing −30/0/30; dawn/day/dusk/night; terrain/3D; quality tiers; fog; and edge masks. Globe projection is not used to imply city-scale curvature. The local effect comes from perspective, modest terrain, atmospheric depth, vignette, and composition while coordinates remain accurate.

Mapbox Standard is an imported style with configuration properties, featuresets, and `bottom`/`middle`/`top` custom-layer slots. It does not expose every classic basemap layer for arbitrary filtering, and terrain can reorder draped layers. The adapter configures the `basemap` import and uses the `top` slot for a restrained GeoJSON Beacon echo. Token-backed QA must still prove label hierarchy, custom-layer placement, selected camera behavior, and day/night transitions before production styling is accepted.

### Beacon rendering

Use a hybrid strategy:

- 5–15 ranked discoveries: HTML/SVG markers for rich accessible interaction and incomplete-ring states;
- area density, clusters, routes, and future larger sets: GeoJSON/vector sources plus WebGL style layers;
- selected state: one React-owned Beacon plus camera padding and an editorial surface;
- never render the whole candidate database as DOM markers.

The map adapter owns source/layer/marker lifecycle. React owns semantic selection and presentation state. High-frequency `move` events update refs or a throttled store, not the whole React tree. Fetch after `moveend`/lens changes with cancellation and a short debounce.

### Stage 3.8 geographic story layer

Journey Playground does not create a second map or a separate route renderer. `MapboxAdapter.syncJourney` owns one GeoJSON source and two `top`-slot line layers: a paper casing and tomato story line. React supplies an ordered array of verified discovery IDs; the adapter derives coordinates from the same ranked records used by geographic Beacons. Empty/short journeys remove the source and layers. This is an authored connector, not a routing service or navigation claim.

Selected-building emphasis also remains inside the Standard path. After the selected camera settles, the adapter projects the audited coordinate, queries the imported Standard `buildings` featureset, and applies `select` only to returned `building-3d` features. The state is cleared on close or replacement. A missing/landmark-only match produces no highlight; React never synthesizes a building polygon.

## State model

- **URL state:** selected discovery, lens, shareable location, and optional time context.
- **Server state:** canonical places, profile, saves, collections, ranking config.
- **Map imperative state:** camera, sources, layers, marker instances, feature state.
- **Ephemeral React state:** open sheet, hover/focus, gesture progress, optimistic save state.

Begin with React state/context and small domain hooks. Add a client store only if cross-route or high-frequency coordination becomes demonstrably awkward. Do not place the Mapbox instance in serializable application state.

## Technical stack evaluation

| Choice | Decision | Notes |
| --- | --- | --- |
| Next.js + React + TypeScript | Accept | App Router supports server-first editorial pages around a client-only map. Use a supported Next.js 16 release and pin exact versions at scaffold time. |
| Tailwind CSS | Conditional | Useful for layout utilities, but semantic CSS custom properties and custom components define the visual system. Do not adopt default component aesthetics. |
| Mapbox GL JS / Standard | Accept with spike | Best current route to rich 3D geography. Accept vendor pricing, token, style-import, and WebGL2 constraints explicitly. |
| Motion library | Defer selection | Start with CSS/View Transitions where suitable; add Motion or GSAP only after interaction prototypes identify a need. |
| Spline | Defer | Suitable for Explorer DNA or entrance moments, never core geography. Must meet an asset/performance budget. |
| Supabase + PostGIS | Accept | Strong V1 fit for geospatial queries, auth, storage, migrations, and RLS. |
| Vercel | Accept | Natural Next.js deployment target. Keep domain logic portable TypeScript/SQL and avoid unnecessary Edge constraints. |
| pnpm | Accept | Use Corepack and a committed lockfile when the app is scaffolded. |

## Security and configuration

- Commit `.env.example`, never real keys.
- Expose only a least-privilege, URL-restricted Mapbox public token to the browser; keep secret scopes off client tokens.
- Enable RLS and explicit grants on every exposed table. The service role is restricted to trusted server/admin jobs.
- Validate all Server Action, Route Handler, import, and upload inputs at the boundary.
- Strip image metadata where appropriate, limit type/size, and moderate community media before public display.
- Store source licenses and attribution with imported records and render required map/data attribution.
- Minimize precise-location retention; coarse session context should be the default unless the user explicitly saves location-dependent history.

## Testing and observability

Use Vitest for pure domain/ranking tests, Testing Library for behavior, Playwright for critical responsive flows, and Supabase SQL/pgTAP tests for functions and RLS. Add visual snapshots only for stable Beacon/detail states, not animated frames.

Capture product events through a typed event catalogue. Capture technical metrics for map initialization, WebGL fallback, layer/source errors, viewport query latency, rank version, LCP, INP, CLS, memory, and map FPS samples. Do not log raw precise location or sensitive profile data into general analytics.

## Stage 7 taste boundary

`/onboarding` and `/account/taste` are dynamic, authenticated server routes. They read a compact owner-only snapshot and pass serializable data into one client interaction surface. Server Actions re-authenticate, validate the active definition and answer shape, deterministically derive the complete preference projection, then invoke a database transaction. No mutation accepts a user ID or uses a service-role credential.

The transaction locks `profile_settings`, checks its monotonic revision, upserts the current answer, replaces only onboarding-sourced preferences, appends a private operation event, and advances state atomically. A unique operation ID makes uncertain retries safe. Stage 7 remains isolated from Explore and ranking: it stores explainable preference evidence but does not score or reorder discoveries.

## Stage 8 recommendation boundary

`/explore` now calls one server-only recommendation service on every request. It uses the caller's cookie-aware Supabase client to run the bounded `discoveries_near` PostGIS RPC, enrich the compact rows with public canonical state and trait evidence, and read only that caller's `user_preferences` and recent interactions. The pure `vilnius-rank-v1` domain ranker owns feature calculation, missing-factor renormalization, reliability, diversity, exploration, reasons, and stable ties. SQL remains responsible for spatial/hard database eligibility; React and Mapbox receive only final product-safe ranked views.

Every Lens is ranked on the server during the request. The client switches among those final sets without receiving a preference vector or invoking rank code. The Explore route is explicitly dynamic and neither personalized output nor session data enters a shared cache. Candidate failure falls back to accepted verified fixtures; preference failure falls back to cold-start factors over the same PostGIS pool. Both states remain inspectable through non-sensitive root attributes and the development-only ranking review.

`ExploreExperience → WorldScene → MapboxSpatialSurface → MapboxAdapter` remains unchanged as the persistent rendering path. Rank changes synchronize marker hosts and the hybrid layer imperatively. The authored Journey continues to use its fixed four eligible stops rather than personalized routing. Beacons, mobile rail, and semantic list consume the same ranked array, so accessibility order cannot drift from the map order.

Recommendation instrumentation uses a narrow authenticated Route Handler and the existing owner-only `user_place_interactions` table. It records version, Lens, position, qualitative label, reason-code names, exploration state, and city-level context. It excludes raw taste, internal scores, and precise location; anonymous events produce no private row.

## Risk register

| Risk | Likelihood / impact | Mitigation and decision gate |
| --- | --- | --- |
| Pocket World is visually weak at city zoom | High / High | Stage 3 camera/style matrix; accept a perspective illusion, not fake geometry. Gate on Vilnius screenshots and interaction accuracy. |
| Mobile GPU, memory, or heat cost | High / High | Capability tiers; fewer 3D objects/effects; no concurrent Spline; test mid-range hardware. Gate on FPS, input latency, and memory sessions. |
| Beacon DOM/perception mismatch | Medium / High | Hybrid rendering, 5–15 marker budget, camera/pitch tests, list fallback, collision rules. |
| Mapbox/React lifecycle bugs and billable remounts | Medium / High | Single adapter, stable map mount, cleanup tests, no wrapper abstraction until needed, track initializations. |
| Mapbox Standard styling limitations | Medium / High | Prove slots/featuresets/labels early; keep a documented fallback to a controlled custom style. |
| PostGIS query or RLS complexity | Medium / High | Database functions with fixed search paths, GiST indexes, explain plans, RLS tests, migration review. |
| Recommendation false precision/filter bubbles | High / High | Interpretable factors, diversity rerank, versioned weights, qualitative fallback until calibrated, explicit exploration quota. |
| External place duplicates/staleness/licensing | High / High | Canonical/source separation, provenance, confidence filtering, human curation, repeatable release imports, attribution review. |
| Vendor cost growth | Medium / Medium | Persist the map, monitor map loads/egress/storage, budgets and alerts, keep domain data portable. |
| Photography rights and quality | High / High | Rights metadata, approved sources, upload moderation, intentional placeholders. |

## Stage 9 addition — saved state and canonical detail

`features/saved-places` owns current-state mapping, the authenticated Server Action,
repository, optimistic hook, Save affordance, account list and standalone detail view.
`features/discoveries/canonical-discovery` maps published RPC output without generating
personalized reasons. `/account/saved` is private/dynamic; `/discoveries/[slug]` is a
dynamic canonical detail page with request-local public-detail deduplication and separate
private saved flags. It does not import or initialize the Explore map.

Explore still owns one Mapbox tree. Its explicit detail permalink uses native history
and records the prior Explore URL; route slug owns in-place detail identity, query state
owns Lens/mode/view when returning, and history owns sheet depth. No parallel-slot or
intercepting-route selection store was added. Direct reload/new-tab details are standalone.

Saves cross Server Action → repository → authenticated SQL RPC. The RPC atomically updates
current saved rows, canonical transition events and idempotency history. Final-set saved
flags are batched; re-entry/focus reconciles private state without refreshing ranking.
Public metadata is never substituted for hidden canonical content when the database is
unavailable. See `SAVED_PLACES.md` and D-028/D-029 for failure, media and history contracts.

## Stage 10 addition — community evidence and moderation

`features/community` owns typed commands, trusted-boundary validation, caller-session
Server Actions and audience-specific projections. Authenticated routes under
`/contribute` create proposals, reviews, votes and reports; `/moderate` requires an active
row in the private moderator allowlist. The standalone discovery route places restrained
community context below canonical editorial content. Explore, ranking, Folio history and
the single Mapbox tree are unchanged.

The database is the workflow authority. `community_command` validates identity, payload,
revision and transition in one transaction; `community_read` returns only owner, public or
moderator DTOs. Ordinary clients receive no raw community-table writes. Consequential
changes append immutable private audit events, and idempotency rows make uncertain retries
stable. Acceptance means `accepted_for_curation`: Stage 10 has no operation that copies
proposal JSON into canonical places, provenance, traits or media.

External evidence is stored only as bounded public-host HTTPS references. The application
does not scrape them and adds no upload/storage surface. Development specimens live only
at `/design-review/community` in development and resolve to not-found in production. See
`COMMUNITY_MODERATION.md` and D-031 for state, privacy and deployment boundaries.

## Stage 11 addition — ordered place, spatial, and temporal stories

`features/collections`, `features/routes`, and `features/events` are separate domain
modules over the Stage 5 normalized tables. Each owns its contract, validation,
session-aware repository, product UI, and route boundary. Collection writes and private
route drafts use Server Action → repository → authenticated database command; React does
not issue Supabase mutations. Editorial routes and events remain trusted-maintenance data.

The established Journey is a presentation adapter over the first stored editorial route,
with its frozen fixture as an explicit repository-failure fallback. `WorldScene` and the
existing `MapboxAdapter` still own one client map. The adapter receives ordered stops plus
an optional authored LineString; without geometry it draws the existing direct connector
and the product labels it a story, not directions. `/routes/[slug]` can render the same
route independently without assuming an Explore history entry.

Mixed-visibility collection and route URLs are dynamic and session-aware. This keeps
private owner reads out of shared caching. Collection items and route points are fetched
as bounded batches, then joined to canonical place projections; event pages perform one
bounded read. Public-only caching is deferred until a separate projection can make the
privacy boundary structural rather than conditional.

Collections, routes, and events are not recommendation candidates. The Stage 11 event
page renders verified civil time but does not redefine Tonight or infer place opening.
See `COLLECTIONS_ROUTES_EVENTS.md` and D-032.

## Research basis

- [Next.js Server and Client Components](https://nextjs.org/docs/app/getting-started/server-and-client-components) and [lazy loading](https://nextjs.org/docs/app/guides/lazy-loading)
- [Mapbox Standard capabilities and limitations](https://docs.mapbox.com/map-styles/guides/standard-styles/), [React integration](https://docs.mapbox.com/help/tutorials/use-mapbox-gl-js-with-react/), and [markers versus layers](https://docs.mapbox.com/mapbox-gl-js/guides/add-your-data/)
- [Mapbox projection behavior](https://docs.mapbox.com/mapbox-gl-js/guides/projections/), [v3 limitations](https://docs.mapbox.com/mapbox-gl-js/guides/migrate/), and [token management](https://docs.mapbox.com/accounts/guides/tokens/)
- [Supabase PostGIS](https://supabase.com/docs/guides/database/extensions/postgis), [RLS](https://supabase.com/docs/guides/database/postgres/row-level-security), and [Next.js SSR auth](https://supabase.com/docs/guides/auth/quickstarts/nextjs)
- [Overture Places](https://docs.overturemaps.org/guides/places/) and [licensing/attribution](https://docs.overturemaps.org/attribution/)
- [OSM tile](https://operations.osmfoundation.org/policies/tiles/) and [Nominatim](https://operations.osmfoundation.org/policies/nominatim/) usage policies

## Stage 12 addition — release boundary

Production now has generic error/not-found surfaces, health/readiness endpoints, tested security
headers, route metadata/robots/sitemap, and opt-in privacy-minimized Web Vitals. Request-local
React caching never converts dependency failure into content absence: public collection/route/event
repositories return `null` only for a valid missing/unpublished row and throw a generic error for
dependency or contract failure. Only Explore has an explicitly named frozen editorial route
fallback during an outage.

The persistent Mapbox client island remains intact. Production uses medium detail; constrained
narrow networks use the existing low-quality 2D tier, preserving Beacons, semantic list, Journey,
selection, and history. Initialization is bounded by a 15-second watchdog that hands stalled
loads to the semantic fallback. All user-specific routes remain dynamic/private/no-store. CI, backup,
restore, rollback, monitoring, and public-release gates are defined in `RELEASE_READINESS.md` and
`OPERATIONS_RUNBOOK.md`.
