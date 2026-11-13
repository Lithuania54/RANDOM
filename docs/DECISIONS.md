# Decision Log

This is a lightweight architecture and product decision record. Use stable IDs. Never rewrite the historical rationale silently: mark a decision superseded and add the replacement. Proposed decisions may be tested before adoption.

## Template

```text
## D-XXX — Title
Date: YYYY-MM-DD
Status: proposed | accepted | superseded by D-XXX
Decision: ...
Why: ...
Consequences: ...
Review trigger: ...
```

## D-001 — Vilnius-first curated vertical slice

Date: 2026-08-29  
Status: accepted; preliminary D-030 expansion supersession withdrawn by D-031

**Decision:** Begin with 30–100 curated/seed Vilnius discoveries and prove discovery quality before broad imports or geographic coverage.

**Why:** Editorial quality, trait calibration, and ranking usefulness are the highest-risk product assumptions. Millions of records would obscure them.

**Consequences:** Seed provenance and quality are first-class work. Import infrastructure and multi-city architecture remain extensible but unimplemented.

**Review trigger:** A validated Vilnius slice needs a second geography or content volume beyond manual curation.

**Stage 10 supersession (2026-09-04):** D-030 replaces only the initial 30–100 volume assumption. The original rationale and Vilnius-first quality policy remain historical evidence and current guardrails.

## D-002 — Modular monolith

Date: 2026-08-29  
Status: accepted

**Decision:** Use one Next.js TypeScript application with domain modules and one Supabase/PostgreSQL backend.

**Why:** It supports the V1 product surface with the fewest deployment and consistency boundaries.

**Consequences:** Domain code must remain modular, but no microservices, Kubernetes, or dedicated rank service are introduced.

**Review trigger:** Measured scaling, isolation, deployment cadence, or ownership needs cannot be solved within the monolith.

## D-003 — Mapbox Standard as a spike-backed basemap

Date: 2026-08-29  
Status: accepted

**Decision:** Prototype Pocket World with Mapbox GL JS v3 and Mapbox Standard before choosing a production basemap treatment.

**Why:** Standard provides 3D buildings/landmarks/trees, terrain, dynamic lighting, and featuresets without a custom renderer.

**Consequences:** The design must respect style-import configuration, slots, layer-order behavior, WebGL2, vendor pricing, and limited classic layer access. A controlled custom Mapbox style remains the fallback.

**Review trigger:** Stage 3 cannot achieve Vilnius hierarchy, performance, or custom-layer placement.

**Stage 3 checkpoint (2026-08-30):** The direct Standard implementation, three treatment configurations, fallback path, hybrid layer, and lifecycle tests exist. Live visual and device evidence is blocked because the repository has no public Mapbox development token. D-003 therefore authorizes the spike only; it does not yet accept a production basemap treatment. Candidate B is a provisional startup configuration, not a winner. Complete `docs/MAPBOX_SPIKE.md` before accepting or superseding this decision.

**Stage 3 token-backed checkpoint (2026-08-30):** The earlier token blocker is resolved. Four revised Editorial Earth treatments render against real Vilnius geography with attribution, geographic Beacons, day/dusk/night, and high/low quality evidence. D · Contemporary Atlas is the evidence-backed recommendation, but production treatment acceptance remains open for product-owner review and a mid-range physical-device thermal session.

**Stage 3.5 checkpoint (2026-08-31):** The product owner approved Editorial Earth as the working visual foundation and provisionally approved Contemporary Atlas, Aperture, and Editorial Folio. The implementation now tests city, district, and local scales through eight authored cameras. The local z15.25 / p67 / b−32 model is the working proposal; D-014 records it separately because screenshot review and physical-device evidence remain open.

## D-004 — Direct Mapbox integration in a persistent client island

Date: 2026-08-29  
Status: accepted

**Decision:** Integrate `mapbox-gl` directly through one adapter/client component, dynamically loaded without SSR, and preserve the instance across Explore detail state.

**Why:** Mapbox recommends direct React integration; an additional wrapper would obscure lifecycle and imperative performance behavior before requirements exist.

**Consequences:** The adapter owns initialization, event cleanup, sources, layers, markers, camera, and capability tiers. React owns semantic application state.

**Review trigger:** Repeated map patterns show a wrapper would remove verified complexity without blocking new Mapbox features.

**Stage 3 evidence (2026-08-30):** Adapter tests prove a single map construction across lens, selection, and ranked-discovery changes, plus marker/listener/map cleanup on final teardown.

## D-005 — Hybrid Beacon rendering

Date: 2026-08-29  
Status: accepted

**Decision:** Use expressive HTML/SVG markers for the final 5–15 recommendations and WebGL style layers for clusters, density, routes, and future large sets.

**Why:** DOM markers enable accessible bespoke states at small counts; WebGL layers scale and integrate spatially.

**Consequences:** Both paths share one Beacon data/state contract and must remain visually related.

**Review trigger:** Mobile profiling shows even the ranked DOM set is too costly or Mapbox adds a stronger accessible custom-layer path.

**Stage 3 evidence (2026-08-30):** The existing React Beacon is portaled into nine geographic DOM marker hosts while a related GeoJSON circle layer exercises the style-layer path. Token-backed mobile profiling remains open.

## D-006 — Supabase PostgreSQL/PostGIS, Auth, and Storage

Date: 2026-08-29  
Status: accepted

**Decision:** Use Supabase for V1 data, geospatial queries, authentication, and moderated media storage.

**Why:** It fits the modular monolith and supports geography, RLS, SSR auth, migrations, and backups without operating multiple systems.

**Consequences:** Every exposed table requires explicit grants, RLS, and tests. PostGIS functions and the service role stay on trusted boundaries.

**Review trigger:** Reliability, regional, compliance, or cost requirements exceed the managed setup.

## D-007 — Canonical places separated from sources and submissions

Date: 2026-08-29  
Status: accepted

**Decision:** External records and community proposals never write directly over canonical places.

**Why:** Deduplication, correction, licensing, moderation, and provenance require an auditable boundary.

**Consequences:** Imports land in staging/source records; reviewed links/merges create or update canonical places.

**Review trigger:** None expected; implementation details may evolve without removing provenance.

## D-008 — Interpretable, versioned ranking

Date: 2026-08-29  
Status: accepted

**Decision:** V1 ranking uses centralized normalized factors, configurable weights/lens modifiers, confidence adjustment, diversity reranking, and evidence-backed reasons.

**Why:** This is testable with small data, debuggable, and honest about uncertainty.

**Consequences:** No ML, embeddings, vector search, or hard-coded frontend scores. Every impression records its rank version.

**Review trigger:** Sufficient behavior data and offline evaluation show a specific limitation that learned methods improve.

## D-009 — Living Cartography as the working design direction

Date: 2026-08-29  
Status: superseded by D-012

**Decision:** Adopt Living Cartography as the working product direction, use Quiet Field Notes as the utility/list language, and restrict Orbital Theatre to bounded signature moments.

**Why:** It best balances distinction, map primacy, mobile use, technical feasibility, and brand potential.

**Consequences:** Production work uses the Living tokens and composition rules. Quiet provides the semantic non-map fallback. Orbital effects require a separately measured need and may not reduce map clarity or mobile ergonomics.

**Stage 1 evidence (2026-08-29):** The isolated design lab produced comparable desktop Explore, selected, onboarding, and nine-state Beacon boards plus 390×844 Explore and selected studies. Living Cartography scored 90/100, Quiet Field Notes 88/100, and Orbital Theatre 77/100 in the documented comparative review. Living led in product-thesis fit, selected-place storytelling, and onboarding expression; Quiet led in clarity and implementation confidence; Orbital led in distinctiveness but lost map area and ergonomic confidence.

**Acceptance after evidence (2026-08-29):** The product owner accepted the evidence-backed recommendation and authorized Stage 2. The Stage 2 browser QA preserves the same hierarchy across desktop, list, 390×844 mobile, selected mobile, and 320px narrow states.

**Supersession (2026-08-30):** The product owner retained Living Cartography's interaction hierarchy but rejected its dark green/lime visual skin. D-012 replaces the visual language without rewriting the Stage 1/2 evidence that led here.

**Review trigger:** Measured Stage 3 Mapbox or mobile evidence shows the direction cannot preserve world primacy, accessibility, or performance.

## D-010 — Minimal dependency policy

Date: 2026-08-29  
Status: accepted

**Decision:** Pin a supported Next.js 16 release and use pnpm/Corepack at scaffold time; add Tailwind, motion, state, Spline, and component packages only against an identified need.

**Why:** The product's visual distinction and mobile performance are harmed by unnecessary defaults and bundle weight.

**Consequences:** Each significant dependency requires a purpose, maintenance/license check, bundle/runtime impact, and removal path.

**Review trigger:** During each implementation stage when a concrete capability cannot be met cleanly by the existing stack.

## D-011 — Stage 2 adapter and mock-ranking boundary

Date: 2026-08-29  
Status: accepted

**Decision:** Put the temporary CSS/SVG Vilnius surface behind `WorldScene`, keep URL/lens/selection state in one client island, and label the deterministic Stage 2 ranker and all supporting evidence as development-only mocks.

**Why:** Stage 2 must prove product structure, Beacon behavior, mobile composition, and accessibility without prematurely introducing Mapbox, backend state, or false ranking precision.

**Consequences:** `Stage2SpatialSurface` is replaceable rather than a production map abstraction. The 36 fixtures remain draft, require verification, and cannot be treated as launch content. Session save and directions make no backend claims.

**Review trigger:** Stage 3 begins the Mapbox spike or Stage 5 replaces fixtures with canonical database records.

## D-012 — Editorial Earth visual language

Date: 2026-08-30  
Status: rejected for continuation; retained as a useful transition

**Decision:** Replace the Living Cartography visual skin with Editorial Earth: light-first neutral surfaces, charcoal type, muted forest, cobalt and vermilion signals, restrained sans-led typography, real architecture/travel photography, minimal chrome, and no HUD/cyber/neon/AI-startup styling. Retain the world → discovery → why it matches → community → utilities hierarchy.

**Why:** The Stage 2/early Stage 3 skin communicated a development interface rather than a credible city-discovery product. Editorial Earth preserves the differentiated spatial interaction while making the content, city, and photography feel natural and culturally grounded.

**Consequences:** Manrope serves all regular UI and Instrument Serif only editorial display moments. Developer language moves off product surfaces. Licensed media carries explicit attribution and exact-place status. Earlier dark green/lime token evidence remains historical only.

**Review trigger:** Product-owner review finds the direction too editorial, insufficiently ownable, or incompatible with real content density.

**Product-owner review (2026-08-31):** Editorial Earth proved the value of warm neutral surfaces, real photography, disciplined hierarchy, and reduced chrome, but the resulting whole felt too sterile and conventionally editorial. Those useful transition lessons remain; the visual direction does not continue unchanged.

## D-013 — Contemporary Atlas, aperture Beacon, and editorial folio

Date: 2026-08-30  
Status: accepted

**Decision:** Use D · Contemporary Atlas as the default Mapbox treatment, the aperture as the primary Beacon form, and A · Editorial Folio as the selected-place composition.

**Why:** The token-backed scorecard gives this combination the best balance of sophistication, naturalness, product fit, geographic readability, photo compatibility, Beacon clarity, responsive continuity, day/night behavior, and non-generated visual character.

**Consequences:** The implementation uses these as locked working components during the bounded Pocket World refinement. A · Natural Editorial, B · Monochrome Earth, C · Soft Realistic, orbit/quiet-ring Beacons, and the split field note remain review evidence, not competing redesign work.

**Acceptance checkpoint (2026-08-31):** The product owner provisionally approved the combination within the approved Editorial Earth foundation. “Accepted” here means approved working components, not a final production basemap or final Pocket World camera.

**Review trigger:** Pocket World screenshot review, physical-device profiling, or a documented custom-style need shows that a component cannot meet spatial, accessibility, or performance goals.

## D-014 — Local Pocket World as the default Explore scale

Date: 2026-08-31  
Status: rejected

**Decision:** Use a local current-area model as the default Explore composition: approximately 1.2km, desktop z15.25 / p67 / b−32, high-quality 3D, daylight, restrained fog and edge haze, and terrain off. Use city z14 and district z14.65 as controlled continuity states rather than the default. Use desktop z16.05 / p68 / b−26 for selection, and mobile z15.5 / p62 / b−27 with at most six visible geographic Beacons.

**Why:** Among eight serious cameras spanning z14–16 and p45–72, local is the first scale where building volumes, trees, lighting, and Beacon depth make Vilnius feel like a place-sized physical model while streets and nearby discovery context remain readable. City remains the most map-like; district is a useful transitional scale.

**Consequences:** Mapbox Standard POI, transit, indoor, admin-boundary, and landmark-icon noise stays off. Place/road labels stay on for orientation. Beacons gain 2m altitude, restrained occlusion, zoom-based disclosure, and a six-marker mobile visual cap. Terrain is separate and opt-in at 0.3×. No coordinate warping, circular mask, void, or Stage 4 gesture work is authorized.

**Evidence status:** Prettier, ESLint, strict TypeScript, 24 tests, and the production build pass. The clean review route and dev-only controls are implemented. The supported browser blocked localhost during the final capture run, so six fresh screenshots and Stage 3.5 runtime metrics are still required before acceptance.

**Product-owner rejection (2026-08-31):** The local z15.25 / p67 / b−32 Pocket World did not provide the intended emotional entry into Vilnius. It over-indexed on a close 3D model, narrowed discovery too early, and inherited Editorial Earth's sterile tone. The implementation remains historical camera evidence; it is not the default.

**Review trigger:** Product-owner review of the six token-backed camera captures, plus mobile and physical-device performance evidence, accepts the proposal or selects another authored candidate.

## D-015 — Journey Playground visual proposal

Date: 2026-08-31  
Status: accepted

**Decision:** Evaluate **Journey Playground** in an isolated review route before product propagation. The system combines road-trip scrapbook narrative, a city poster wall, verified geography, travel ephemera, restrained street texture, and the Journey Line as its primary brand primitive. It preserves **world → discovery → why it matches → community context → utilities**.

**Why:** The references support confident object scale, collage, printed texture, irregular editorial composition, and human marks. This gives Vilnius a more adventurous and ownable entry without becoming childish, game-like, cyber, luxury-editorial, or random sticker decoration.

**Working recommendation:** Direction A · Road Trip Scrapbook provides the clearest narrative. Combine it with Direction C's map scale and Direction B's category-object language. Bright Journey, Route Stop, and the “I found something” selected-place composition are recommendations, not approvals.

**Consequences:** `/design-review/journey-playground` contains the three homepage directions, three Mapbox Standard custom-theme palettes, three Beacon families, selected place, six design-only event posters, category objects, route motion, verified-only maps, and independent 390×844 compositions. No product route adopts this visual system before approval.

**Product-owner approval (2026-08-31):** Road Trip Scrapbook is the homepage foundation; Living Poster Map supplies map scale/layering; City Sticker Book remains a secondary category-object language; the Journey Line, colorful flat-print palette, Route Stop Beacon, “I found something” selected state, and Nuggets-like fictional event posters are accepted. The flat Stage 3.75 map treatment is not accepted as the final world. D-017 evaluates the approved system on a pitched 3D Pocket World before any product propagation. Stage 4 remains blocked.

## D-016 — Verified-only seed rendering

Date: 2026-08-31  
Status: accepted product-owner guardrail

**Decision:** A real map may render only a seed whose name, official address, longitude/latitude, existence, category, official source, and independent coordinate cross-check are recorded. Conflicts remain `needs_review`; unsupported editorial route labels remain `unverified`.

**Why:** A real place at an approximate or invented point is more misleading than an explicit gap. Geographic trust is a product feature.

**Consequences:** Discovery records now carry `location`, `officialAddress`, `verificationStatus`, `coordinateSource`, `sourceUrl`, `secondarySourceUrl`, and `verifiedAt`. Of 36 audited records, 26 are map-eligible, eight need review, and two are unverified. The latter ten appear only in a labeled development queue. See `docs/SEED_DATA_AUDIT.md`.

**Review trigger:** New primary or cross-check evidence resolves a conflict, or a canonical Stage 4 data pipeline replaces these development fixtures.

## D-017 — Bright Pocket as the Stage 3.8 merge recommendation

Date: 2026-08-31  
Status: accepted

**Decision:** Recommend **Bright Pocket** as the Journey Playground × 3D Pocket World foundation. Keep Mapbox Standard, high-quality 3D buildings/trees/landmarks/facades, dynamic light, restrained fog, neutral architecture, cream land, blue water, green parks, tomato journey signal, and terrain off. Use desktop z15.1 / p64 / b−28 and mobile z15.45 / p60 / b−26 for Explore.

**Why:** Bright Pocket best preserves the approved Road Trip Scrapbook optimism and Journey Line while restoring the physical buildings, perspective, vegetation, shadow, and atmospheric depth lost in Stage 3.75. Printed Pocket is the strongest restrained geographic alternative; Street Pocket is the strongest expressive/event alternative but has more orientation risk.

**Consequences:** `/design-review/playful-3d` contains exactly these three treatments on one persistent Mapbox instance, seven verified Beacons, an authored four-stop geographic connector, selected MO and fictional event-to-map states, mobile compositions, and day/golden/dusk/night controls. Product data remains the strongest color; buildings stay neutral. Mapbox Standard building feature state is applied only when the selected audited coordinate resolves to a rendered `building-3d` feature. No fake footprint is drawn when it does not.

**Evidence:** Ten local Chrome/Playwright captures cover all three treatments, recommended Explore/route/selection/event, 390×844 Explore/selection, and sequential day/dusk. The MO query returned one rendered 3D building feature. Prettier, ESLint, strict TypeScript, 29 tests, and the production build pass. Same-instance treatment moves remained 689–695ms in local development; heap readings were GC-sensitive and no stable palette-specific cost appeared.

**Product-owner approval (2026-08-31):** “APPROVE BRIGHT POCKET FOR PROPAGATION INTO THE EXISTING EXPLORE ROUTE.” This approval selects the existing Bright Pocket camera and visual hierarchy. It does not authorize Stage 4, turn-by-turn navigation, live event ingestion, or unresolved seed data.

## D-018 — Propagate Bright Pocket through a bounded production Explore layer

Date: 2026-09-01  
Status: accepted

**Decision:** The real `/explore` route uses the accepted Bright Pocket Mapbox Standard configuration on one persistent client island. Browse shows eight verified discoveries with exact-place media. Journey uses the fixed Lukiškės Prison 2.0 → MO Museum → Užupis Art Incubator → Bernardine Garden coordinate sequence as a direct geographic connector, not routing. Browse/Journey, lens, lighting, selected place, and list state are URL-addressable.

**Why:** This preserves the approved world → discovery → match → community → utilities sequence while moving only validated Stage 3.8 language into production. Requiring verified coordinates and exact-place media prevents design-review specimens, fictional events, and unresolved records from leaking into the product route.

**Consequences:** Design-review controls remain isolated from `/explore`. Selection, lens, lighting, and mode changes reuse the same Mapbox canvas. Mobile retains visible world context; list and reduced-motion fallbacks remain complete. The daylight refinement is limited to documented basemap/fog/overlay values. Stage 4, live data, authentication, routing, and production recommendation infrastructure remain out of scope.

**Evidence:** Nine captures are indexed in `artifacts/stage-3-9/explore-propagation/README.md`. A local production run kept Mapbox initialization at one through Journey, selection, and lens changes; the selected move settled in 693ms. Prettier, ESLint, strict TypeScript, 36 tests across eight files, and the Next.js production build pass. Physical mid-range thermal profiling remains a release gate, not a claimed result.

## D-019 — Native mobile interaction system on the persistent Explore map

Date: 2026-09-01  
Status: accepted

**Decision:** Implement the Stage 4 mobile interaction layer on the existing Bright Pocket `/explore` route. Use one semantic active discovery for rail, Beacon, and camera preview; native horizontal rail scrolling; and a three-state selected sheet with a pointer-drag handle plus keyboard control. Keep map pan/pinch, rail swipe, sheet drag, content scroll, and Back behavior in separate interaction zones.

**Why:** Mobile discovery needs direct manipulation without turning a map into a stack of competing gestures. Keeping the map alive and separating preview from selection preserves spatial continuity while allowing the field-guide narrative to remain accessible without gestures.

**Consequences:** The persistent Mapbox adapter adds a reduced-motion-aware, center-only preview reframe. URL query state stays shareable; native history retains only `peek` / `partial` / `full`, and no pixel offset is serialized. Found Journey stops and saves stay local to the visit. Local Chrome Playwright coverage is added for the rail/sheet/Back and Journey/found paths; it uses installed Chrome, not a bundled browser download. Stage 5 remains blocked.

**Evidence:** Eleven reviewed local-Chrome captures are indexed in `artifacts/stage-4/mobile-interaction/README.md`. The final gate results are recorded with that evidence. This is not physical-device thermal, FPS, or deployed-token evidence; those remain release work.

## D-020 — Intentional exposed/private/ingest schema layout

Date: 2026-09-01  
Status: accepted

**Decision:** Keep product-facing, RLS-protected relations in the exposed `public` schema; keep provider/source links in non-exposed `private`; keep audited import candidates in non-exposed `ingest`; reserve `extensions` for PostGIS/pgTAP. Disable automatic table exposure and grant every client privilege explicitly.

**Why:** Supabase exposes `public` through the Data API by default. Separating operational product projections from source/import internals makes browser exposure intentional and lets grants fail before RLS where a client should have no relation access at all.

**Consequences:** `anon` and `authenticated` have no schema usage or table grants in `private`/`ingest`. Public profile fields live in `profiles`; locale/onboarding state lives in owner-only `profile_settings`. New public tables require an explicit migration containing both grants and RLS.

**Evidence:** Two clean resets, application-schema lint, and 59 pgTAP assertions pass. Normal clients receive permission errors for source/import access; trusted service tests retain intended access.

## D-021 — Audited seed queue before canonical promotion

Date: 2026-09-01  
Status: accepted

**Decision:** Generate local seed SQL deterministically from the accepted TypeScript fixtures, preserve all 36 audit records and 72 evidence sources internally, and promote only the 26 `verified` records to published canonical places. Stable `vno-###` keys map to deterministic canonical/source UUIDs.

**Why:** The accepted verified-only rendering rule must survive persistence without treating blocked coordinates or provider records as canonical truth.

**Consequences:** Eight `needs_review` and two `unverified` candidates have no canonical place ID and cannot enter spatial results. Provider records remain replaceable; photo rights and audit URLs survive the import. No ratings, visits, contributors, popularity, or confidence values are fabricated.

**Evidence:** Seed drift checks and two resets retain identical hashes/counts. Database tests assert 26/8/2 promotion gates and live anonymous repository parity passes for all 26 published records.

## D-022 — Compact security-definer spatial projection

Date: 2026-09-01  
Status: accepted

**Decision:** Expose bounded `discoveries_near` and `discoveries_in_view` RPCs as compact candidate DTOs. Use `security definer` only to project three reviewed provenance fields from private source tables; fix `search_path` to empty, schema-qualify every reference/operator, avoid dynamic SQL, and restrict execution to intended API roles.

**Why:** Map candidate reads need public provenance without granting browser access to source/import relations or returning giant joins. PostGIS geography and status predicates keep candidate retrieval correct and indexable without implementing ranking.

**Consequences:** Radius, bounds, viewport span, and result limits are enforced in PostgreSQL. The partial discoverable-place GiST index serves both inner query shapes. Production-scale natural plans must be re-profiled because the seed corpus has only 26 rows.

**Evidence:** pgTAP covers bounds, limits, longitude/latitude order, unpublished filtering, role execution, and blocked-record exclusion. `artifacts/stage-5/spatial-explain.txt` records both RPC timing and the explicit GiST index paths.

## D-023 — Repository-controlled data source with fixture-default production behavior

Date: 2026-09-01  
Status: accepted

**Decision:** Route server-side discovery reads through one `DiscoveryRepository` contract. Keep fixtures as the default; allow Supabase only through a development server environment switch after schema/security/parity gates. Use a typed `fetch` boundary to the Supabase REST RPC instead of adding an SDK whose current release requires a newer Node/WebSocket runtime.

**Why:** React and Mapbox should not know the persistence source, and Stage 5 must not force a Node 22 upgrade or scatter Supabase clients merely to call one RPC.

**Consequences:** The Supabase implementation accepts only URL plus publishable key; no service-role key or client-side configuration exists. The switch throws in production, has no product UI, and preserves the accepted Stage 4 mock-ranking/presentation overlay until later ranking work replaces it.

**Evidence:** Generated schema types, four repository unit tests, live anonymous Data API parity for 26 records, fixture/Supabase browser verification, existing mobile E2E, and production build pass without Mapbox changes.

## D-024 — Cookie-based Supabase SSR auth on Node.js 22+

Date: 2026-09-01 · Status: accepted

**Decision:** Raise the repository runtime floor to Node.js 22 and pin `@supabase/supabase-js@2.112.4` plus `@supabase/ssr@0.12.5`. Use request-scoped browser/server clients, async Next.js cookies, verified claims, and a narrow Next.js 16 `proxy.ts` session-refresh boundary.

**Why:** Current supported SSR auth requires cookie-aware PKCE exchange and the current Supabase client peer/runtime set. Server Components need authenticated identity on first render without trusting stale client state.

**Consequences:** This supersedes only D-023's reason for avoiding the SDK; its fixture-default repository and typed discovery fetch remain unchanged. Auth/private routes are dynamic and private/no-store. No application path imports a service-role credential, and the browser client exists only for auth lifecycle behavior.

**Evidence:** Node.js 24.20 validation, unit tests, real-session integration, local confirmation/recovery E2E, multi-tab sign-out, Stage 4 regression E2E, and production build.

## D-025 — Transactional, idempotent auth-profile synchronization

Date: 2026-09-01 · Status: accepted

**Decision:** Create `profiles` and `profile_settings` from an `auth.users` after-insert trigger. Call one private conflict-safe helper for both signup and backfill; accept only a bounded display name from user metadata and retain database defaults for system fields.

**Why:** A database-owned invariant is atomic with user creation, works across every signup channel, and avoids a client/server retry gap that could leave a valid auth user without a product profile.

**Consequences:** A broken trigger can block signup, so its function is deliberately small, schema-qualified, non-executable by client roles, and covered by pgTAP. Stage 7 receives `onboarding_state = 'not_started'` but no onboarding behavior.

**Evidence:** Fresh reset, schema lint, 12 trigger-specific assertions within the 71-test database suite, real Supabase session checks, and confirmation E2E.

## D-026 — Current answers plus append-only onboarding operations

Date: 2026-09-01 · Status: accepted

**Decision:** Treat one row per user/version/question in `onboarding_answers` as current truth, retain every start/answer/skip/reset operation in private `onboarding_events`, and replace the complete onboarding preference projection inside the same revision-checked transaction.

**Why:** Users must be able to revise answers without accumulating duplicate influence, while uncertain retries, definition changes, and support investigations still need a trustworthy history. Recomputing from the full current set is easier to explain and test than incrementally mutating weights.

**Consequences:** Client writes use authenticated, schema-qualified functions with monotonic revisions and unique operation IDs. `skipped` is distinct from incomplete or completed; question skips contribute no evidence. Reset removes current answers and onboarding-derived preferences but preserves history and future manual/behavioral evidence. Stage 8 owns candidate scoring and ranking separately.

**Evidence:** Fourteen focused domain tests, 43 Stage 7 pgTAP assertions within the 114-assertion database suite, real User A/User B/anonymous sessions, and five local-Chrome onboarding flows cover completion, resume, skip, revision, reset, privacy, and retry behavior.

## D-027 — Version-controlled deterministic recommendation V1

Date: 2026-09-03
Status: proposed for product-owner acceptance

**Decision:** Use `vilnius-rank-v1` as a server-side, version-controlled TypeScript ranker over the existing bounded PostGIS candidate RPC. Keep the documented `.32/.18/.12/.12/.10/.08/.08` factor priors, renormalize genuinely available factors, apply a separate reliability floor, use signed confidence-weighted trait compatibility, then perform deterministic diversity/exploration reranking. The shared versioned Lens definitions feed both product copy and rank modifiers. Product Explore receives only qualitative ranked views and structured authored reasons; numeric diagnostics remain development-only.

**Why:** Two people in the same Vilnius context must see defensibly different fields without introducing black-box models or leaking private taste. Keeping configuration in Git makes each order reproducible and reviewable. Separating score quality from evidence reliability keeps cold start useful and missing evidence honest.

**Consequences:** `/explore` is dynamic and ranks with the caller's RLS session; no personalized result enters shared caching. The current 26-row spatial pool yields eight exact-media eligible results. A `0.65` effective confidence prior is applied only in ranking to curated/source-rule traits whose stored seed confidence is null. Distance uses 250 m buckets and an explicit decay. Mapbox remains persistent, Journey stays authored, and Stage 9 saves remain local. Canonical impression/open events use the existing owner-only interaction table without raw taste, exact location, or internal score. `Tonight` remains night-suitability, not live opening status.

**Evidence:** Pure tests cover determinism, bounds, hard eligibility, signed negatives, missing factors, reasons, diversity, exploration, selection, tie breaking, and small movement. A real-session integration uses 26 PostGIS candidates and persisted `vilnius-taste-v1` projections; User A/User B top results differ and RLS hides cross-user evidence. Local Chrome covers anonymous, two profiles, Lens, revision, failure fallback, instrumentation, and one Mapbox initialization. Twenty warm local runs record 49.94 ms median / 69.11 ms p95 total on the small corpus. Captures and profile findings are indexed under `artifacts/stage-8/ranking/` and `RANKING_EVALUATION.md`.

**Review trigger:** Product-owner acceptance of the factor/confidence priors, exact-media gate, `Tonight` limitation, and documented supply gaps. Any later weight, template, distance, reliability, or diversity change requires a new rank version and offline comparison; do not mutate `vilnius-rank-v1` in place.

## D-028 — Supersede the exact-photo eligibility gate

Date: 2026-09-04
Status: owner policy accepted; implementation locally verified; presentation acceptance pending

**Decision:** The Stage 9 brief accepts D-027's V1 priors, provisionally accepts the
`0.65` curated confidence prior, and accepts Tonight as suitability rather than live
opening status. It rejects exact photography as a permanent hard gate. Implement
`vilnius-media-v2`: an explicit 26-record allowlist permits intentional field-note
presentation; eight records keep exact photographs and eighteen need no unrelated image.
Issue `vilnius-rank-v1.1` for reproducibility; do not retune score weights.

**Consequences:** Other eligibility checks remain unchanged. Canonical photo metadata
overrides fixture imagery, including a null/removal result. Product Folio, list and rail
share the honest visual component. Legacy seed-study media and original Stage 8 evidence
remain historical, not rewritten. Future records require an explicit presentation approval.

**Evidence so far:** Three media-policy unit tests confirm the allowlist split, reject
unknown records, and honor canonical photo removal. The real PostGIS supply/profile
comparison is pending: Docker Desktop fails while initializing its local
`sailor-ingest.sock` socket. No Docker reset, volume deletion, database mutation, or save
implementation has been performed. Full Stage 9 acceptance remains open; see `SAVED_PLACES.md`.

### D-028 follow-up — recovery and measured supply

The host blocker above is resolved without resetting the database. The local ports moved
to `553xx` to avoid Windows exclusions. The real anonymous PostGIS RPC now yields **26/26
eligible**, versus 8/26 under the old gate; zero candidates remain blocked. The five-profile
comparison is stored separately under `artifacts/stage-9/supply-evaluation.json`. There
are 8 exact photos, 0 production contextual photos, and 18 intentional no-photo records.
The prior eight-record evidence is retained. Weights and other priors are not retuned.

## D-029 — Atomic private saved state, restrained continuation and durable native history

Date: 2026-09-04
Status: implemented and locally verified; ready for product-owner acceptance

**Decision:** Use `saved_places` for current truth, with a private idempotency ledger and
canonical save/unsave transition event in the same transaction. Collections remain later
named/public-grouping scope. Session ownership is checked in the Server Action and SQL
boundary; ordinary clients cannot bypass the atomic operation. No-op retries are recorded
without generating behavioral evidence. Unsave removes the saved signal, not adds dislike.

**Interaction:** Use optimistic state with rollback and same-ID retry. Anonymous Save
returns through auth with a clear one-time-ready prompt, not automatic mutation. Dynamic
batch reads, owner-change clearing and cached-history reconciliation prevent stale or
cross-owner flags without immediately reranking the map.

**Navigation:** Keep the established native-history Explore tree mounted when its explicit
permalink is opened. Canonical path owns the detail slug; that history entry retains the
origin query and sheet state. A hard load resolves public canonical detail separately,
without Mapbox or generic personalized reasons. This is smaller than introducing a second
intercepted route/parallel-slot selection authority. Browser evidence has confirmed one
map initialization and the same canvas through Save/detail/Back/Lens/Journey.

**Limits:** The current canonical detail repository is bounded to the small Vilnius corpus;
larger supply requires indexed/paginated access. Idempotency ledger retention and multi-tab
conflict UX remain future operational review items; same-place requests serialize safely.

**Final evidence (2026-09-04):** 102 app tests, 136 pgTAP assertions, all four real-session
integrations, 29 browser tests across Stage 4/6/7/8/9 and production, formatting, lint,
strict TypeScript, production build and drift checks pass. Twenty production samples
measure the final-set saved read at 10.79 ms median / 16.13 ms p95. `STAGE_9_REPORT.md`
records the evidence index, private/no-store proof, cold local map caveat and owner review.

**Adversarial follow-up (2026-09-05):** Independent save/security, routing/media and
ranking/evidence audits found no Save ownership bypass. An inherited profile UPDATE
grant allowed owner changes to `contributor_status`; migration `20260905001000`
restricts member updates to display name/avatar and leaves creation to the auth trigger.
This is an authorization correction, with six pgTAP checks and real-session denial proof;
it adds no community or moderation behavior. Browser assertions now also cover Forward
and mobile Full → detail → Back. The refreshed evidence lives separately under
`artifacts/stage-9/reverification-2026-09-05/`.

The Stage 8 taste-revision regression exposed a test-only DOM observation race: its
last mutation returned HTTP 200 with all ten answers and a completed profile, but the
helper waited on the now-unmounted question. Reading result/question in one DOM snapshot
removes that race without changing onboarding or ranking semantics.

## D-030 — Quality-gated Vilnius content expansion and community pipeline

Date: 2026-09-04
Status: superseded by D-031 before implementation; preliminary scope retained as history

**Decision:** Accept Stage 9, including D-028/D-029, `vilnius-rank-v1.1`,
`vilnius-media-v2`, all 26 eligible records and native-history detail behavior.
Supersede only D-001's initial volume assumption: Stage 10 requires at least **150
verified, publishable, high-quality Vilnius discoveries**, preferably 180–250+ if
evidence permits. Quantity never overrides quality; a shortfall stays explicit.

**Pipeline:** Source adapters and community forms both produce proposals. Validation,
deterministic matching, review and atomic audited promotion separate them from canonical
places. Provider IDs are not canonical IDs. Corrections retain identity; merges/splits
require reviewed history and must not break saves, events or URLs. Acquisition strategy,
license decisions and dataset state are recorded in `CONTENT_PIPELINE.md`; community
authority and state machines are recorded in `COMMUNITY.md`.

**Consequences:** Preserve weights, anonymous Explore, Bright Pocket, one Mapbox, taste,
private saves and authored Journey. No Stage 11/12 expansion, ML, feeds, reputation,
route optimization or live opening claims. Stage 10 omits photo uploads: evidence URLs
and explicitly approved no-photo presentation are sufficient; no public upload bucket
or unreviewed photo is introduced. Details/Saved need indexed/paginated reads before
expanded supply, and candidate limits require measured 100/150/200 comparisons.

**Evidence status:** Documentation/schema inspection and primary-source research started.
The current published baseline is still 26; no new candidate is yet claimed approved.
Stage 10 is not complete. See `IMPLEMENTATION_PLAN.md` for the ordered remaining gates.

## D-031 — Community evidence with explicit moderation, not canonical application

Date: 2026-09-06
Status: implemented and locally verified; ready for product-owner acceptance

**Authority:** The current Stage 10 brief accepts Stage 9 commit `ae42a86`, D-028/D-029,
`vilnius-rank-v1.1`, `vilnius-media-v2`, explicit post-auth Save and native detail history.
It replaces preliminary D-030 with community primitives/moderation only. No 150-place
expansion, ingest pipeline, collections, feed, uploads or Explore redesign is included.

**Decision:** Reuse the Stage 5 community tables, restrict ordinary mutations to validated
authenticated RPCs, and expose purpose-specific owner/public/moderator projections.
A private, trusted-admin-maintained moderator allowlist is independent of profiles.
Transitions are revision-checked, idempotent and append an immutable private audit.
Reports never expose moderator notes or other reporters through owner/public reads.

**Canonical boundary:** A proposal can be accepted for curation, not applied. Stage 10
provides no canonical application RPC or button. Corrections record a server-derived base
snapshot and timestamp; stale acceptance is rejected until changes are requested and the
author rebases. Canonical place fields, source links, traits, photos and ranking remain
unchanged. Later application requires a separately reviewed, provenance-preserving design.

**Evidence:** New-place proposals become available to other signed-in contributors only
after a moderator opens review. Corrections remain owner/moderator-only. Authors cannot
self-vote; support/challenge/retraction changes one current vote, never publication.
Moderators cannot adjudicate their own items. Source URLs are bounded HTTPS references,
explicitly unverified, never scraped during user requests. There is no upload surface.

**Reviews:** One current review per author/place, discrete verbal visit assessment and
optional `quiet`, `atmospheric`, `unexpected` personal observations. No stars, public
averages, consensus claims or ranking inputs. Published edits re-enter moderation.
Only successful review submission emits `review_submitted`; direct event forgery is denied.

**Scope of validation:** Server and database enforce field/URL/geography/state bounds.
Vilnius proposals use longitude 25.0–25.5, latitude 54.55–54.85, with a deliberate map
point and address context. Local account quotas supplement invariants and operation
deduplication; deployment-scale identity/IP abuse protection remains a release requirement.
`COMMUNITY_MODERATION.md` tracks implementation, tests, limitations and final evidence.

**Implementation evidence:** Migration `20260905001100_community_moderation.sql` realizes
the constrained workflows, audience projections, idempotency and immutable audit without a
canonical-application path. Product routes and real Chrome flows cover proposals,
corrections, reviews, votes, reports and explicit moderator actions. Security review found
and closed inherited interaction-event forgery, scalar JSON fail-open cases, column-grant,
stale-snapshot and SQL boolean-precedence defects before acceptance. Exact final gate totals
are recorded in `STAGE_10_REPORT.md`; Stage 11 remains unstarted. Final evidence is 110
application tests, 181 pgTAP assertions, five real-session integrations, 32 browser tests,
clean drift/type/seed/lint checks and a passing production build.

## D-032 — Distinct ordered stories across place, space, and time

Date: 2026-09-06
Status: implemented and locally verified; awaiting product-owner acceptance

**Collections:** Keep Saved as singular private memory and use the existing normalized
collection tables for deliberate grouping. Collections have immutable globally unique
slugs, only private/public visibility, and explicit editorial/member provenance. Member
ownership comes from the session. Contiguous integer order is maintained under a parent
row lock, and actor-scoped operation IDs make create/edit/add/remove/reorder/archive safe
to retry without touching unrelated collections.

**Routes:** Public routes are trusted editorial records; member routes remain private
drafts in Stage 11. The author controls stop order. Canonical place geography controls a
linked stop, while a geographic-only stop owns its point. An optional bounded LineString
is an authored path; otherwise the rendered straight line is explicitly a story connector.
Duration/distance are optional labelled editorial estimates, and stored-geometry length
is never described as road or travel distance.

**Journey:** Promote the accepted four-stop Vilnius Journey to the seeded editorial route
repository when available, with the historical fixture as failure fallback. Do not rewrite
its one-map, Found, Lens, or native-history interaction merely to prove persistence.

**Events:** Store individual bounded instances as `timestamptz` plus an IANA civil timezone.
Keep scheduled/postponed/cancelled lifecycle separate from upcoming/ongoing/past clock
classification. Only approved published events are public, and organizer/source identity,
source URL and observation/publication timestamps survive the projection. Stage 11 has no
recurrence expansion, scraping, or broad aggregation.

**Ranking/cache:** Collections, routes, and events do not enter `vilnius-rank-v1.1`; Tonight
remains suitability unless a separately labelled event is shown. Mixed-visibility pages are
dynamic and session-aware so a private story cannot enter shared output caching.

**Why:** The product needs durable narratives without collapsing memory, curation, spatial
storytelling, and time into a generic content model or implying social, navigation, and
live-event capabilities that do not exist.

**Review trigger:** Product-owner acceptance of member public collections, editorial-only
public routes, immutable slug policy, authored estimate labels, and individual-event scope;
or evidence that a dedicated public cache projection is required.

## D-033 — RPC-only protected workflows and private profiles

**Status:** Accepted for Stage 12 release hardening, 2026-09-08.

Authenticated workflow writes use bounded security-definer RPCs; raw writes to settings,
preferences, onboarding, interactions, Saved, collections/routes, and community state are denied.
Profiles are owner-visible rather than a public member directory. Public community attribution is
returned only through curated RPC projections. This closes privilege bypass without adding a
social/profile product surface.

## D-034 — Distinguish absence, outage, and frozen Explore fallback

**Status:** Accepted for Stage 12 release hardening, 2026-09-08.

A valid missing/private/unpublished public story is 404. Dependency/contract failure is a generic
error and must not be collapsed to 404. Explore alone may use the frozen approved route fixture on
an outage; a successful database `null` never resurrects unpublished content. This preserves the
map journey while keeping direct canonical URLs authoritative.

## D-035 — Manual V1 account deletion with owner-only preparation

**Status:** Accepted temporarily; legal/operations approval required before public launch.

V1 uses a verified operator request, an owner-only domain-cleanup transaction, then Supabase Auth
Admin deletion. Self-service destructive cascade is deferred because community safety/audit
retention requires a policy decision. The manual workflow is a release gate, not a reason to expose
an admin credential or silently retain identifiable data.

## D-036 — Adaptive map detail and provider-neutral observability

**Status:** Accepted for Stage 12 release hardening, 2026-09-08.

Production desktop keeps Bright Pocket with medium 3D detail. Narrow data-saver/2G/3G/sub-2 Mbps
clients use the existing low-detail 2D tier after a measured 12.6-second constrained miss; map
readiness improved to 5.35 seconds without replacing the persistent map. Health and opt-in redacted
Web Vitals are provider-neutral; a hosted error/alert vendor requires owner approval. A 15-second
initialization watchdog converts a stalled Mapbox load to the existing semantic fallback instead
of leaving the world indefinitely busy.

## D-037 — Engineering complete is not public release approved

**Status:** Accepted for Stage 12.

The local codebase may be classified `READY AFTER MANUAL GATES` only after the final regression.
Public use additionally requires deployed auth/HTTPS/token/backup/monitoring/abuse proof, legal and
privacy approval, content-owner signoff, screen-reader testing, and physical iPhone/Android checks.

## D-038 — Upgrade insecure requests only on an explicit HTTPS origin

**Status:** Accepted for Stage 12 release hardening, 2026-09-08.

The CSP adds `upgrade-insecure-requests` only when `NEXT_PUBLIC_SITE_URL` explicitly starts with
HTTPS. Playwright WebKit correctly applied the unconditional production-mode directive to the
local HTTP origin, rewrote Next.js asset requests to unavailable `https://localhost`, and left the
server-rendered fallback unhydrated. Exact production HTTPS configuration is already a release
gate; scoping the directive to that condition preserves the deployed defense without making local
production verification browser-dependent. HSTS and the remaining CSP/header policy are unchanged.

## D-039 — Build artifacts must prove a public credential boundary

**Status:** Accepted for Stage 12 release hardening, 2026-09-08.

The final production suite exposed an ignored local service-role JWT under a `NEXT_PUBLIC_` name:
community reads failed their role grant and a draft event bypassed RLS. The value was replaced with
the current local publishable key and the client was rebuilt. `pnpm security:scan` now examines
tracked files and built client chunks, including decoded JWT roles, and runs after `pnpm build` in
CI. It reports file/category only, never credential values. Hosted key restriction and rotation
remain deployment gates.

The same cross-browser pass showed that WebKit does not guarantee focus on a clicked button.
Discovery selection therefore records `event.currentTarget` from Beacon, rail, list, and Journey
triggers and restores that exact control after Back; it does not infer the origin from
`document.activeElement`.

## D-040 — The Vilnius Field Ledger is the proposed post-V1 visual direction

**Status:** Proposed for product-owner approval, 2026-09-11. Phase 1 design direction only;
not authorized for production or Phase 2 implementation.

**Authority:** Stage 12 remains the released-quality engineering baseline. D-001 through
D-039, persistent Mapbox lifecycle, durable URL/history behavior, vilnius-rank-v1.1,
identity, RLS, Saved, moderation, stories, provenance, and release/security contracts are
unchanged. This decision records a presentation recommendation rather than silently
replacing earlier design evidence.

**Decision:** Recommend The Vilnius Field Ledger as the one post-V1 art direction while
retaining Near / Elsewhere as the product name. The system combines an ordered cultural
archive—paper, soot, folio rows, source records, documentary media, and a bound contents
spine—with one civic-tomato life line. Landing is most expressive; Explore and the city
index are operational/editorial; detail and stories are calmer; auth/account are quiet;
moderation remains functional.

The recommended signature elements are a Viva La Vida pull-tab with the explicit instruction
Enter the city, an archive sleeve/contact-sheet collection object, and a layered Explore
Index for Quick lenses, data-backed categories/traits, editorial editions, and search.
Familjen Grotesk is proposed for Phase 2 type evaluation with Manrope retained for body/UI
and Instrument Serif restricted to rare authored notes. Mapbox Standard, one map, semantic
list, adaptive detail, verified imagery/Field Records, and ranking explanations remain.

**Alternatives retained for bounded evaluation:** a registration dial or departure strip
for Viva; a tabbed dossier or route-only folded-map envelope for collections/stories; a city
deck for a later data-supported journey flow; and edge chapter tabs as a rejected navigation
fallback. Phase 2 should implement only the recommended cohesive mini-product, not competing
websites.

**Evidence and next gate:** The production/design-review audit, supplied and additional
reference analysis, responsive rules, accessibility/performance constraints, alternatives,
page blueprints, and exact development-only prototype scope are recorded in
DESIGN_REDESIGN_PHASE_1.md. Product-owner approval of the direction, four signature elements,
type trial, future root Home intent, first editorial editions, and eventual Places URL is
required before Phase 2. No production visual change is approved by this entry.

## D-041 — Phase 2 Field Ledger prototype is ready for owner review, not production

**Status:** Implemented as a development-only visual prototype, 2026-09-11; product-owner visual
approval remains pending.

The approved Phase 1 direction is represented by one cohesive mini-product under
`/design-review/v2`. Familjen Grotesk and Manrope are the rendered type system; Instrument Serif is
not used by the prototype. The implementation adopts the bound contents spine/mobile Index, Viva
La Vida pull-tab, real Mapbox register Beacons and folio rail, ruled Places register, honest Field
Record, collection sleeve/contact sheet, and seven-step contribution dossier. Beyond the Postcard
is a dated static editorial selection of seven verified records and is explicitly non-algorithmic.

All new presentation code and tokens remain review-scoped. Existing fixtures, image provenance,
mock explanation boundary, persistent map implementation, collection membership, contribution
fields, production URLs, auth, ranking, RLS, Saved, and moderation semantics are unchanged. The
prototype performs no community write and introduces no runtime dependency.

The browser evidence covers 1440/1024/768/390/320, keyboard entry, dialog focus restoration,
reduced motion, overflow, and one map initialization. Exact results, performance limitations,
screenshots, compromises, and owner questions are recorded in `DESIGN_REDESIGN_PHASE_2.md` and
`artifacts/design-redesign-phase-2/`. Production must continue to return 404 for the review routes.
No part of this decision authorizes propagation, a root Home change, or Phase 3.

## D-042 — Phase 2R supersedes the rejected Field Ledger visual system

**Status:** Phase 2 rejected by product owner; Phase 2R implemented in development-only review routes
and ready for product-owner visual review, 2026-09-12. Production propagation and Phase 3 remain
unapproved.

The owner rejected the Field Ledger metaphor, beige/black/tomato palette, permanent institutional
spine, Familjen-led hierarchy, pervasive folio numbering, ruled rectangles, archive styling, and the
existing Home, Index, Places, contribution, collection, and Explore chrome. D-040 and D-041 remain as
history, not visual authority.

Phase 2R may reuse only the review route boundary, verified fixtures, image provenance, Mapbox
lifecycle, URL/history behavior, accessible dialog/focus logic, search semantics, responsive
contracts, and other non-visual infrastructure. Its visual decisions must come from direct browser
inspection of DB Union, HuyML, Mecha, and AREA. Initial rendered type testing selects League Gothic
with Newsreader and a neutral system UI sans; this is a review choice, not production approval.

The completed review system uses paper, ink, and mist neutrals with sparing ultraviolet and signal
chartreuse. Home adopts DB Union's type/image-aperture relationship; Places adapts HuyML's active
image/index rhythm; Contribution follows Mecha's sticky-context vertical story; Collections use an
AREA-informed tactile folder; and Explore returns visual priority to one Mapbox canvas. The rejected
ledger spine, tomato palette, universal folios, and ruled-card grammar do not carry forward. Evidence
is retained under `artifacts/design-redesign-phase-2r/` and the final implementation remains isolated
to `/design-review/v2`.

## D-043 — Phase 2S makes discovery interaction explicit without production propagation

**Status:** Implemented in development-only review routes, 2026-09-12; product-owner visual approval
remains pending. Phase 3 and production propagation are not authorized.

Phase 2S retains Phase 2R's approved visual foundations while replacing its ambiguous interaction
layer. Global navigation, Search, and discovery Ways are separate. Real map readiness owns the HuyML-
informed verified-record line without a fake delay. The Places route is a Jesper Landberg-informed
living index of exactly 26 approved verified records with desktop wheel/keyboard progression and a
separate native mobile sequence.

Explore presents nine development-ranked recommendations within 26 city-context markers on the
existing single Mapbox instance. A low-noise monochrome editorial treatment is the selected review
candidate; a pitched Printed Pocket alternative remains available only through `?compare=1` for
comparison evidence. The redundant bottom ribbon is removed and Ways progressively discloses its
deeper taxonomy. Home, contribution, and collection receive bounded clarity and readability changes,
not new concepts.

Implementation detail, reference translation, browser evidence, verification, and the required owner
decision are recorded in `DESIGN_REDESIGN_PHASE_2S.md` and
`artifacts/design-redesign-phase-2s/`. This decision does not change D-042's production boundary or
any Stage 12 product, data, security, ranking, or map-lifecycle contract.

## D-044 — Phase 2T requires photo-backed abundance and a flat coloured review map

**Status:** Implemented for development review, 2026-09-12; product-owner approval, production
propagation, Phase 3, and Phase 4 remain unapproved.

The product owner rejected Phase 2S's monochrome map and found 26 places insufficient. Phase 2T
therefore uses a review-only corpus of 100 verified Vilnius identities with exact-place, licensed,
source-linked photography and 1–4 word activity labels. A browseable record without exact media is
not shown in the Phase 2T public-facing review surfaces; the earlier Field Record treatment remains
documented as history and in production data contracts.

Explore keeps the existing persistent Mapbox Standard lifecycle but fixes the review presentation at
pitch 0, bearing 0, and a restrained custom colour hierarchy. All 100 places render as a GeoJSON
context layer; nine unchanged development-ranked results receive stronger interactive aperture marks.
The required Mapbox logo and Mapbox/OpenStreetMap attribution remain visible through supported
controls. Contribution keeps Stage 10 boundaries and proposal semantics while adding an independent
review-only map that supports pan, zoom, point placement, drag, Standard building selection when
available, explicit coordinates, change, confirmation, and mobile controls.

All new research data, imagery, presentation, routes, audit tooling, and screenshots remain isolated
to `/design-review/v2` and `artifacts/design-redesign-phase-2t/`. They do not mutate canonical
production discoveries or authorize a release. Counts, gaps, performance observations, evidence, and
verification are recorded in `DESIGN_REDESIGN_PHASE_2T.md`.

## D-045 — One review-only visual language and a return to the 3D city

**Status:** Implemented for visual review, 2026-09-13; owner approval and production rollout remain unapproved.

The latest visual-director brief rejects D-044's flat camera and the earlier wheel-driven index. The six core review surfaces now share League Gothic/Arial, paper/ink/cobalt, restrained motion and native scrolling. Home uses an explicit Viva La Vida Explore aperture; searching uses a real-image line; Places combines a large index with an active photograph; contribution uses vertical question chapters; the existing authored collection becomes a tactile sleeve.

The review camera is pitched at 58° with bearing −22° and zoom 15.2. The 100-place review context, nine unchanged recommendations, production data and Stage 12 contracts are retained. No backend, security, moderation, ranking or production rollout work is authorized by this decision. D-044 and earlier screenshots remain historical evidence. Rendered choices, responsive checks, evidence and remaining limitations are recorded in `DESIGN_VISUAL_DIRECTION.md` and `artifacts/design-redesign-visual-direction/`.

## D-046 — The review system uses an editorial guide hierarchy instead of a poster hierarchy

**Status:** Implemented for development-only visual review, 2026-09-20; owner approval and production rollout remain unapproved.

The owner identified visible problems across type, color, overlays, density, and page hierarchy in the current `/design-review/v2` system. This refinement replaces League Gothic as the pervasive display voice with the already-bundled Newsreader face for editorial names and headings, while Arial remains the neutral UI and body face. The palette moves from green paper plus hard black capsules to cooler chalk paper, blue-charcoal ink, slate metadata, restrained cobalt actions, pale structural surfaces, and thin neutral borders.

Map controls, Ways, selected-place cards, the menu/search dialog, location utilities, event tickets, collection cards, route stops, and contribution fields now share the same restrained geometry and surface logic. Page-title scale is reduced, novelty rotations and folder/polaroid effects are removed, and mobile layouts use explicit overflow, spacing, and target-size rules. The refinement is isolated in `visual-refinement.module.css` after the existing review styles so earlier implementation evidence remains inspectable in history.

This decision changes presentation only. The 3D map, verified review corpus, recommendations, event sources, contribution semantics, navigation, URLs, database, ranking, identity, Saved, moderation, security, and Stage 12 production behavior are unchanged. No Stage 4 or production propagation is authorized.

## D-047 — Owner review requires a compact modern guide, mapped visit context, and visual events

**Status:** Implemented for development-only visual review, 2026-09-20; owner approval and production rollout remain unapproved.

The owner rejected D-046's Newsreader/Arial combination, oversized place spacing, dark community panel, disconnected Home composition, and low-visual event programme. The review system now uses the bundled variable Familjen Grotesk family for display, body, and interface roles, with weight and scale—not unrelated typefaces—providing hierarchy. A centered translucent toolbar replaces the edge-aligned header, and Home is rebuilt as a bounded introduction/portal grid with its location preview attached to the active image and the place rail returned to normal document flow.

Place pages use a compact hero, smaller reading scale, restrained spacing, a light blue community surface, and a real Mapbox location preview inside Visit details. Events add image-led featured cards only where an exact verified place photograph exists, label that imagery as venue photography, emphasize date/status/category, and render every listing with a published event coordinate or exact verified venue coordinate on one map. Listings without evidence-backed coordinates remain in the semantic programme and are not assigned invented locations.

The Home portal is a block-level absolute layer inside a bounded-ratio visual frame. This avoids the percentage-height cycle found during 2549×1274 owner review, keeps the portal inside the hero, and guarantees a separate document-flow boundary before the Worth knowing rail at wide, desktop, tablet, and mobile widths.

This is presentation-only review work. Event sources, dates, venue names, verified coordinates, image provenance, discovery ranking, route behavior, production URLs, auth, Saved, moderation, security, and database contracts are unchanged. No Stage 4 or production propagation is authorized.

## D-048 — Discovery must sell the visit, and route creation is no longer a primary task

**Status:** Implemented in development review, with one bounded production Explore simplification,
2026-09-21. Production propagation of the wider visual redesign remains unapproved.

The owner rejected the review Home, Places, and place-detail hierarchy as visually unconvincing and
identified route creation as an impractical product task. The `/design-review/v2/routes` chapter is
removed, and production Browse no longer offers “Make me a journey” or “Enter journey.” Existing
authored journey data and direct `?mode=journey` compatibility remain intact so stored stories and old
links are not destroyed; this is a removal of route creation/discovery UI, not a database rollback.

The review Home is now a direct choice between the map, the full place catalogue, useful moods, and
one image-led place story. Places becomes a responsive photographic catalogue with category counts,
purpose, neighborhood, editorial reason, and traits on every card. Place detail uses a compact
image/text composition, an evidence-backed visit map, practical facts, quiet empty community context,
and a visual onward place. Generic activity descriptions were rewritten as more specific reasons to
go without adding unverified claims.

The new visual layer uses local Newsreader for editorial character, Familjen Grotesk for interface
clarity, warm neutral paper, deep green ink, restrained green/aqua accents, asymmetric image rhythm,
and a hand-drawn two-stroke underline. It translates principles from By Chudy, Recent, Collect UI,
Beautiful UI, Open Source UI, and usability-focused Reddit discussions; it does not copy a reference,
add a custom cursor, hijack scroll, or introduce a motion dependency. Data, media provenance, maps,
auth, Saved, moderation, and security boundaries are unchanged.

## D-049 — The city model is the review product’s primary visual object

**Status:** Implemented for development-only visual review, 2026-09-21; owner approval and
production rollout remain unapproved.

The owner removed Collections and Search from the current review navigation and made the city model
the product’s primary visual idea. The supplied Founders, Inc. Instagram reel was inspected directly:
its relevant principle is the path from reference photography and spatial annotation to an extruded,
navigable building model. The review implementation adopts that sequence without claiming historical
reconstruction, photogrammetry, AI generation, or façade accuracy that the repository cannot prove.

Explore now presents the existing Mapbox building geometry as a warmer, closer, high-pitch Vilnius
model and explains a three-step interaction: read the city, pick a verified place, and open its exact
photograph. Home names this as the main experience and uses a more compelling five-place editorial
set. The image corpus itself remains the same 190 exact-place, source-linked review corpus; consistent
crop, contrast, and saturation treatment replaces arbitrary visual variation without changing image
bytes or provenance.

The review Collections routes and components are deleted, while production collection contracts and
account/public collection routes remain unchanged. Review Search is removed instead of leaving a
non-primary interaction in the header. The four remaining desktop chapters use a true centered grid,
and the active chapter is crossed by the established aqua/green hand-drawn stroke. Events begins with
eight verified venue photographs and explicitly states that each photograph shows the venue, not the
event. No production propagation, Stage 4 work, new dependency, or unverified media is authorized.

## D-050 — Photo-derived landmark field supersedes the generic city-model explanation

**Status:** Implemented for development-only visual review, 2026-09-21; production rollout remains
unapproved.

The owner rejected D-049’s dark explanatory Home banner and the interpretation that a normal pitched
Mapbox view reproduced the supplied reel. The banner and the three-step Explore instruction panel are
removed. The default review Explore view is now a coordinate-positioned photographic city field:
verified source photographs become upright place planes, and seven priority landmarks use
AI-assisted transparent cut-outs derived from those same audited photographs. A compact landmark
index makes selection reliable; the persistent Mapbox view remains available as the secondary
“Street map” mode.

This is a visual prototype of the reel’s photograph → isolated architecture → spatial placement
sequence, not photogrammetry, surveyed geometry, a historically accurate reconstruction, or evidence
of façade depth. Generated cut-outs are stored separately under `public/images/photo-city/`; canonical
place media, source URLs, licenses, coordinates, and production routes are unchanged. The UI calls
them “photo-derived landmarks” rather than exact photographs. No new runtime dependency or Stage 4
work is introduced.

## D-051 — Photographic landmarks belong on the map, not on a separate model board

**Status:** Implemented for development-only visual review, 2026-09-22; production rollout remains
unapproved.

The owner rejected D-050’s separate isometric photo field and its view switch as another prototype
layer rather than a useful city interface. Review Explore now has one map canvas. Seven existing
photo-derived landmark cut-outs are anchored to their verified coordinates on a brighter daytime
Mapbox style; the remaining verified places stay available as restrained map points. Landmark names
appear on focus, hover, or selection instead of forming a permanently overlapping label cloud.

The “Photo city / Street map” switch, Explore title card, lens label, location status, and “Browse
places” button are removed. Ways remains the single optional discovery control. The centered desktop
navigation now keeps its active aqua/green cross behind the complete word so the label remains fully
legible. A shared system of fifteen restrained editorial marks—crosses, underlines, circles, brackets,
highlights, and corner strokes—adds variety to meaningful words across Home, Places, Events, and
Contribute without obscuring text or changing content semantics.

This supersedes D-050’s separate photo-city surface, picker, and secondary-map mode. It does not
change coordinates, canonical photographs, attribution, ranking, data repositories, authentication,
or production routes, and it makes no photogrammetry or façade-accuracy claim.
