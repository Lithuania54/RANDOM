# Implementation Plan

## Working method

Deliver one evidence-producing milestone at a time. Do not build later-stage infrastructure to make an early prototype appear complete. Every milestone ends with a runnable or reviewable artifact, explicit acceptance evidence, updated decisions, and a recommendation for the next milestone.

## Stage 0 — repository inspection and planning

**Status:** complete.

Deliverables: product brief, three-direction design proposal, architecture, data model, ranking design, decision log, risk register, contributor rules, and phased plan.

Completion criteria:

- Empty repository state and lack of constraints are recorded.
- V1/non-V1 boundaries and Vilnius-first strategy are explicit.
- Major Mapbox, mobile, Beacon, React, PostGIS, ranking, and source-data risks have gates.
- No production scaffold or large dependency has been added.

## Stage 1 — design exploration and system

**Status:** complete. Comparative design-lab evidence and 18 captures are preserved in `design-lab/`; D-009 records the accepted direction.

Create low-cost visual prototypes for Quiet Field Notes, Living Cartography, and Orbital Theatre. Compare the same Explore, selected-discovery, onboarding choice, and mobile state in each. Build tokens, typographic roles, Beacon anatomy, motion storyboards, and accessibility annotations; use static maps/media where possible.

Completion criteria:

- Desktop and 390×844 mobile compositions exist for all three directions.
- Beacon default/hover/focus/selected/community/event states are legible without color alone.
- Reduced-motion equivalents and non-map list behavior are shown.
- A scored review selects or revises the recommended direction.
- Final token and asset choices are documented with licenses.

## Stage 2 — application shell and mock spatial prototype

**Status:** complete. The application shell, 36 validated draft fixtures, nine-state Beacon contract, eight lenses, URL-synchronized selection/list state, and responsive world/detail/list compositions are implemented.

Scaffold a supported Next.js 16 App Router project with TypeScript, pnpm, lint/format/test commands, design tokens, route groups, accessible primitives, and 30–100 validated Vilnius seed records. Build the responsive Explore shell with a static/cheap spatial surface before live Mapbox.

Completion criteria:

- `pnpm lint`, `pnpm typecheck`, `pnpm test`, and `pnpm build` pass.
- Explore, selected detail, mobile sheet, and list fallback work with keyboard/touch.
- Seed schema validates provenance, traits, coordinates, and media rights.
- No generic component-library visual defaults remain.

Acceptance evidence (2026-08-29):

- `pnpm lint`, `pnpm typecheck`, `pnpm test` (12 tests), and `pnpm build` pass.
- Browser QA passed at 1440×960, 390×844, and 320×844 with no horizontal overflow or console errors; visible mobile interactive targets are at least 44px.
- Captures in `artifacts/stage-2/screenshots/` cover desktop Explore, Quiet lens, selection, full list, mobile Explore, mobile selection, and the 320px check.
- No Stage 3 dependency or integration was introduced.

## Stage 3 — Mapbox Pocket World prototype

**Status:** Stage 3.9 production propagation complete. D-017 accepts Bright Pocket, and the real `/explore` route now carries its Browse, Journey, selection, list, responsive, and reduced-motion states. Physical-device profiling remains a release gate. Stage 4 remains blocked.

Integrate Mapbox GL JS directly inside a persistent client island. Run a Vilnius camera/style matrix across Standard settings, terrain, 3D features, light presets, fog/atmosphere, masking, and Beacon layer placement. Implement the hybrid Beacon adapter and 5–15 ranked mock items.

Completion criteria:

- The selected Vilnius treatment is accurate, distinctive, and documented with fallback screenshots.
- Camera, selection, lens changes, source/layer cleanup, and map persistence are tested.
- Map initialization counts and token restrictions are verified.
- Mid-range mobile tests record FPS, memory, interaction latency, and thermal observations.
- A quality tier disables costly features without breaking discovery.

Implemented evidence (2026-08-30):

- Pinned `mapbox-gl@3.29.0` is integrated directly through `WorldScene → MapboxSpatialSurface → MapboxAdapter`; there is no React wrapper.
- Four treatments, eight Pocket World cameras across city/district/local scales, zoom/pitch/bearing controls, Standard light/theme/granular 3D configuration, separated terrain, fog and edge haze, hybrid DOM/GeoJSON Beacons, progressive disclosure, responsive selection padding, geolocation states, five map states, attribution, and three quality tiers are implemented.
- `pnpm lint`, `pnpm typecheck`, `pnpm test` (20 tests), and `pnpm build` pass. Tests cover lifecycle persistence/cleanup, coordinates, padding, reduced motion, Beacon state, unsupported WebGL, and fallback behavior.
- Token-missing browser QA passes at 1440×900, 390×844, and 320×700 without console errors or horizontal overflow. The nine-item list and selected-detail flow remain usable.
- Stage 3.5 repository gates pass on 2026-08-31: Prettier, ESLint, strict TypeScript, 24 Vitest tests across seven files, and the production build. Direct HTTP checks return `200` for the review, clean camera, and selected-place routes.

Superseded Stage 3.5 gate:

- D-014 was rejected and its six-image acceptance gate no longer selects the product direction. The camera evidence remains historical.
- Local installed Chrome now provides the supported Playwright capture path for Stage 3.8. The public development token remains local and excluded from Git.

Stage 3.8 implemented evidence (2026-08-31):

- `/design-review/playful-3d` compares exactly Bright Pocket, Printed Pocket, and Street Pocket using one persistent Mapbox Standard instance with pitched high-quality buildings, trees, landmarks, facades, dynamic light, treatment fog, and terrain off.
- Seven verified-only discoveries, a four-stop geographic GeoJSON Journey Line, numbered journey/visited Route Stops, selected MO with live 3D context, conditional Standard building feature state, fictional event-to-map specimens, and 390×844 compositions are implemented.
- The approved Road Trip Scrapbook entry and tomato Journey Line now transition into the same line as real map geometry; no duplicate map, classic/custom renderer, routing claim, event ingestion, or Stage 4 interaction work was added.
- The ten-image local Chrome/Playwright matrix is listed in `docs/MAPBOX_SPIKE.md`. Prettier, ESLint, strict TypeScript, 29 tests across seven files, and the production build pass. A same-instance Bright → Printed → Street run kept initialization at one with 689–695ms authored moves; no stable treatment-specific performance difference appeared.

Stage 3.9 implemented evidence (2026-09-01):

- D-017 records the exact product-owner approval for Bright Pocket propagation. `/explore` now uses its desktop z15.1 / p64 / b−28 and mobile z15.45 / p60 / b−26 cameras, detailed Standard 3D, terrain off, and the documented daylight contrast refinement.
- Browse exposes eight verified, exact-media candidates. Journey uses the exact four-stop audited sequence and direct GeoJSON connector, with next/found states and a semantic ordered fallback. Fictional events, review controls, unresolved records, routing, and travel-time claims are absent.
- Browse/Journey, lens, light, selected place, and list state are URL-addressable without remounting the Mapbox island. Local production evidence kept initialization at one and canvas identity stable; selected movement settled in 693ms.
- The nine-image evidence matrix covers required desktop, mobile, fallback, selection, Journey, and daylight/dusk states. The 390×844, 320px, 1366×768, and reduced-motion checks pass without horizontal overflow or application errors.
- Prettier, ESLint, strict TypeScript, 36 tests across eight files, the Next.js production build, and direct `/explore` HTTP checks pass. Sustained physical mid-range thermal profiling and deployed-token restriction remain release work, not completed claims.

## Stage 4 — mobile interaction system

Implement one-handed lens/recenter controls, Beacon selection, swipeable recommendations, sheet drag states, camera padding, gesture conflict rules, and non-map navigation.

Completion criteria:

- Core flow succeeds at 320px and 390px widths with touch and screen-reader navigation.
- Map gestures, sheet drag, horizontal swipe, and browser navigation do not conflict.
- Orientation, safe areas, reduced motion, and WebGL fallback are covered.

### Stage 4 implemented evidence (2026-09-01)

- The real `/explore` route uses one `activeDiscoveryId` for the native snap rail, matching Beacon focus, and small Mapbox preview reframe; opening a card changes only `selectedId` and a semantic `peek` / `partial` / `full` sheet state.
- Pointer movement is rendered through a CSS variable and committed on release. The sheet handle, rail buttons, semantic list, Journey controls, and location fallback provide non-gesture access. Phone landscape remains in the mobile interaction layout through 900×520.
- URL query state remains shareable; native history records only the transient sheet state. Journey found progress is explicitly local and non-persistent. The same map remains mounted through browse, selection, Journey, next-stop, and Back flows.
- `@playwright/test` is a development-only dependency because these cross-surface, pointer/history regressions need repeatable local Chrome coverage. It uses the locally installed Chrome executable rather than downloading a browser.
- Eleven reviewed local-Chrome captures are indexed in `artifacts/stage-4/mobile-interaction/README.md`. Final formatting, lint, strict typecheck, Vitest, mobile Playwright, build, and real-route checks are recorded there and in D-019.

## Stage 5 — Supabase and PostGIS foundation

Status: **complete (2026-09-01)**

Create local Supabase configuration, reviewed migrations, seed import, canonical/source separation, spatial RPCs, generated types, RLS policies, and backups/restore documentation. Keep UI on mock adapters until schema tests pass, then switch through the same repository interfaces.

Evidence: Six forward-only migrations replay from zero; two consecutive resets reproduce 26 verified published places while 10 blocked audit records remain non-exposed. PostgreSQL 17.6/PostGIS 3.3.7, GiST paths, 59 pgTAP assertions, application-schema lint, generated-type drift, deterministic seed drift, live anonymous Data API parity, 47 Vitest assertions, two Playwright journeys, fixture/Supabase browser checks, and the production build pass. See `SUPABASE_FOUNDATION.md` and `artifacts/stage-5/spatial-explain.txt`.

Completion criteria:

- Fresh local setup and reset are deterministic.
- Spatial queries use GiST indexes and bounded results with explain evidence.
- RLS/privilege tests cover anonymous, owner, other user, and service/moderator roles.
- No service key or unrestricted source/import table reaches the client.

## Stage 6 — authentication

Status: **complete (2026-09-01)**

Add Supabase cookie-based SSR auth, sign-up/login/logout/recovery, protected contribution routes, and profile creation. Preserve useful anonymous browsing.

Evidence: Next.js 16 `proxy.ts` refreshes request-scoped cookie sessions; Server Components validate claims and RLS before rendering `/account` or `/contribute`. Local email confirmation and full recovery/password reuse pass through Mailpit and PKCE callbacks. The database profile trigger is deterministic/idempotent, 71 pgTAP checks and real-session User A/User B/anonymous/public access checks pass, 63 Vitest assertions pass, all six Stage 6 Chrome flows pass, and both Stage 4 mobile regressions remain green. Screenshots and sanitized email evidence are under `artifacts/stage-6/authentication/`; architecture and operational details are in `AUTHENTICATION.md`.

Completion criteria:

- Auth works across refresh and server/client navigation without session leakage or shared ISR.
- Error, loading, recovery, and rate-limit states are accessible.
- Auth email delivery/configuration is documented for each environment.

## Stage 7 — taste onboarding and Explorer identity

Build comparative calibration, preference persistence, skip/resume, initial profile generation, and a restrained Explorer DNA result. Use no heavy Spline scene until the HTML/CSS interaction is validated.

Status: complete on 2026-09-01. The versioned ten-question definition, deterministic recomputation, current-answer and append-only-history model, authenticated transactional RPCs, skip/resume/revise/reset flows, evidence-based identities, HTML/CSS/SVG Explorer DNA, responsive product routes, and development review route are implemented. See `ONBOARDING.md` and D-026.

Completion criteria:

- Choices map transparently to versioned preference updates.
- Flow is keyboard/touch accessible and works with reduced motion.
- Users can revise preferences; partial onboarding never traps them.

## Stage 8 — recommendation V1

Implement candidate retrieval, centralized feature calculations, lens modifiers, confidence adjustment, diversity rerank, reasons, rank versioning, and fixtures.

Status: complete on 2026-09-03 pending product-owner acceptance. `vilnius-rank-v1` ranks real bounded PostGIS candidates on the server, consumes owner-only `vilnius-taste-v1` preferences, handles missing factors and failures explicitly, synchronizes one product-safe order across Beacons/rail/list, preserves the persistent Mapbox/Journey systems, and records privacy-safe canonical recommendation events. The diagnostic review route, golden profile evaluation, local performance evidence, and Stage 8 browser matrix are documented in `RECOMMENDATION_ENGINE.md` and `RANKING_EVALUATION.md`.

Completion criteria:

- All acceptance criteria in `RECOMMENDATION_ENGINE.md` pass.
- The map shows only the final ranked set and remains stable during small movements.
- Product instrumentation distinguishes impressions and opens, reserves explicit dismissals without misclassifying close, and leaves saves local until Stage 9.

## Stage 9 — discovery details and saving

Connect editorial discovery routes/overlays, media, source/community context, open/time facts, save/unsave, and optimistic states.

Status: implementation and local reverification complete on 2026-09-05, ready for owner
acceptance. The media policy now permits 26 audited candidates (8 exact photographs,
18 intentional no-photo layouts); `vilnius-rank-v1.1` preserves scoring priors. Private
atomic saves, canonical details, optimistic retry, safe auth return and persistent-map
history are verified. All required gates pass; evidence, caveats and the 26-item handoff
are in `SAVED_PLACES.md` and `STAGE_9_REPORT.md`. The independent adversarial audit also
closed an inherited profile self-promotion grant; final totals are 102 app tests,
142 database assertions and 29 browser tests. Forward and mobile Full-sheet restoration
are explicitly verified. The separate Stage 9 commit excludes preliminary Stage 10
decision notes; no Stage 10 implementation is included.

Completion criteria:

- Detail URLs work independently and from Explore without unnecessary map remount.
- Save state is authorized, idempotent, and reconciles failures.
- Images meet rights, alt, responsive sizing, and LCP requirements.

## Stage 10 — community primitives

Implement submission/correction, structured review, confirmation vote, report, and a minimal moderator queue. Community provenance is visible everywhere.

Status: implementation and local verification complete on 2026-09-06; ready for owner
review. The Stage 5
community relations now support explicit revisioned state machines through authenticated
command/read RPCs, a private moderator allowlist, idempotency ledger and immutable audit.
Product routes cover new-place and field-level correction proposals, structured reviews,
support/challenge evidence, private reports and a restrained moderator queue/detail. An
accepted proposal is retained as `accepted_for_curation`; it cannot mutate canonical data.
Explore and `vilnius-rank-v1.1` remain unchanged. Final gate totals and limitations will be
recorded in `COMMUNITY_MODERATION.md` and `STAGE_10_REPORT.md`.

Completion criteria:

- Proposals cannot directly publish or overwrite canonical records.
- Text, structured input and external evidence URLs are validated and moderated; no upload
  surface is added in this stage.
- RLS and audit history cover every workflow transition.

## Stage 11 — collections, routes, and events foundations

Status: **implementation and local verification complete (2026-09-07); ready for owner
review**. D-032 fixes the ownership, order, authored-path, estimate, timezone, provenance,
recurrence, caching, and ranking boundaries. The existing Stage 5 tables now support scoped
session-aware commands/reads, the accepted four-stop Journey is database-backed with a frozen
failure fallback, and one official source-backed event proves the time model. The 29-item
handoff and limitations are in `STAGE_11_REPORT.md`; Stage 12 has not begun.

Deliver expressive collection pages, ordered collection items, authored multi-stop routes, and time-bounded events. Do not add collaboration, route optimization, or broad event aggregation yet.

Completion criteria:

- Schemas and APIs support order, attribution, visibility, time zones, and future extension.
- The map can tell one curated route story without navigation claims.

## Stage 12 — hardening and release readiness

Complete performance budgets, accessibility audit, device/browser matrix, analytics/privacy review, security review, backups/restore drill, cost alerts, error handling, and content QA.

Status: **local engineering complete on 2026-09-08; READY AFTER MANUAL GATES**. The final
authoritative pass is green across formatting/lint/types/build, 132 application tests, 242 pgTAP
assertions, database drift/type/seed/parity, six real-session integrations, 12 Chrome release
flows, and four browser-engine journeys. Constrained LCP/INP, desktop long tasks, physical devices,
assistive technology, deployed infrastructure, policy, operations, and content-owner signoff remain
explicit release gates in `RELEASE_READINESS.md`; engineering completion is not public approval.

Completion criteria:

- Critical journeys meet agreed Web Vitals and mobile map budgets.
- Keyboard, screen-reader, contrast, touch, and reduced-motion audits pass.
- Production RLS, token restrictions, source attribution, privacy disclosures, monitoring, and rollback are verified.
- A Vilnius content owner signs off every launch record.

## Cross-stage definition of done

For every implemented stage:

- behavior has proportional unit/integration/end-to-end coverage;
- lint, typecheck, tests, and production build pass;
- mobile and reduced-motion behavior are manually verified;
- loading, empty, error, and permission states are intentional;
- performance and accessibility regressions are not deferred without a logged decision;
- relevant docs and `DECISIONS.md` are updated in the same change.

## Historical pre-recovery next prompt

Stage 9 checkpoint (2026-09-04): the owner supplied acceptance/supersession decisions in
D-028. Media-policy code and unit tests are implemented; real supply evaluation is blocked
by Docker Desktop's local runtime-socket startup failure. Resume with that evaluation,
then durable saves and canonical details as specified in `SAVED_PLACES.md`. No Stage 10
work has started. The historical suggested prompt below predates the owner review.

Begin **Stage 9 — save/unsave and discovery details persistence** only after the product owner accepts D-027 and the Stage 8 evidence. Read `AGENTS.md`, `RECOMMENDATION_ENGINE.md`, `RANKING_EVALUATION.md`, `DATA_MODEL.md`, and D-027 first. Preserve `vilnius-rank-v1`, anonymous Explore, Bright Pocket, the persistent Mapbox instance, the authored Journey, owner-only auth/RLS, and recommendation-event semantics. Implement real save/unsave persistence and factual detail loading without adding community UI, changing ranking priors, exposing numeric match, or redesigning Explore.

## Historical Stage 9 next step — resolved by explicit Stage 10 request

The preceding checkpoint is historical and resolved. Review `STAGE_9_REPORT.md`, the
field-note fallback, safe post-auth prompt and native-history tradeoff. Item 26 contains
the recommended Stage 10 prompt. The owner subsequently authorized Stage 10 community
primitives on 2026-09-06; preserve this text as the handoff that preceded that request.

## Historical next step — complete Stage 10 only

Review `STAGE_10_REPORT.md`, the accepted-for-curation boundary, external-link/no-upload
model, moderator allowlist and remaining deployment requirements. Do not start Stage 11
collections, routes or events without a separate explicit request.

## Historical next step — Stage 11 owner review

Review `STAGE_11_REPORT.md`, `COLLECTIONS_ROUTES_EVENTS.md`, and D-032. Accept or revise the
five product boundaries in report item 28 before authorizing Stage 12. No release-readiness
implementation or Explore redesign is implied by Stage 11 completion.

## Stage 12 implementation evidence — 2026-09-08

Stage 12 stays within V1: security/RLS hardening, recovery proof, public repository error semantics,
accessibility/focus/touch fixes, responsive image fallback, adaptive map detail, health/telemetry,
headers, metadata, CI, backup/restore, browser evidence, and operations/security/release documents.
No recommendation V2, ML, collaboration, optimization, aggregation, scraping, Spline, or new major
surface was added.

The authoritative regression passed format/lint/types, application/pgTAP/database/type/seed/parity/
shadow checks, every real-session integration, production build, browser suites, credential scan,
and route/header checks. The current next step is deployment/manual gate execution from
`RELEASE_READINESS.md`, not post-V1 feature work.
