# Stage 9 — Saved places and durable discovery details

Status: implementation and local reverification complete on 2026-09-05; ready for owner
visual acceptance. Stage 8 remains the historical accepted baseline; no Stage 10
implementation is included in this handoff.
The checkpoints below preserve the actual sequence, including resolved blockers.

## Media-policy supersession

The product owner rejected exact photography as a permanent eligibility gate.
`vilnius-media-v2` explicitly approves the field-note/no-photo composition for the
26 audited canonical records. This is an allowlist, not automatic future-record approval.
Eight exact photographs retain source, credit, license and exact-place metadata.
The remaining eighteen use typography, category, neighborhood, address and coordinates;
no unrelated photograph is presented as the place. Image-load failure uses the same
honest composition. Canonical media removal overrides local fixture photography.
Historical neutral-study seed media and Stage 8 captures remain unchanged.

`vilnius-rank-v1.1` records this eligibility change; factor weights, confidence prior,
Lens semantics, diversity and thresholds are unchanged. Exact photography remains a
positive quality component. Verification, publication, moderation, operation, distance
and source completeness remain required. Supply evaluation precedes save implementation.

## Persistence boundary

Existing collections model named, optionally public groupings, not the singular private
saved state. Use a private owner/place current-state relation with an atomic canonical
interaction event per transition and a private operation ledger for retries, including
no-ops. Server Actions derive session identity; browser inputs carry only place, intent
and operation ID. No service-role application client.

`public.saved_places` has primary key `(user_id, place_id)`, `saved_at`, owner-only SELECT
RLS, and an owner/time index. Clients cannot write the table directly. The
`set_saved_place` RPC validates a stable discovery identifier, boolean intent and UUID
operation ID; derives `auth.uid()`; serializes mutations using the caller's profile row;
checks canonical visibility for saves; and changes state plus `discovery_saved` or
`discovery_unsaved` in one transaction. No-op operations emit no interaction event but
are remembered in `private.saved_place_operations`. A repeated operation returns current
state without reapplying an old intent; reusing an ID with another payload is rejected.
Direct client save/unsave event inserts are denied so current state cannot diverge.

The mutation path is Server Action → saved repository → authenticated Supabase RPC.
The browser never supplies authoritative ownership. Removing an already-removed or
hidden place is safe; saving an unpublished, rejected, unverified or permanently closed
place is rejected. Canonical public queries and the Saved join omit unavailable content;
private save UUIDs do not grant access to canonical fields or source tables.

## Client state and failure behavior

One shared hook/control drives the Folio, mobile sheet, direct detail and account list.
The rail and semantic list use a restrained Saved label. Mutations are optimistic, block
same-place double clicks, and roll back to the last confirmed state on failure. Retry
reuses the operation ID, including after an uncertain network result. Pending state,
semantic pressed state, error text and a retry action are exposed; Peek has a separate
screen-reader status. No cookie, sessionStorage or localStorage record is presented as
an account save. The existing local Journey found mark remains distinct.

Server data is dynamic/private and never shared-cache keyed. Final recommendation IDs
are queried in one saved-state batch, not once per Beacon. A separate batched refresh on
mount/re-entry/focus reconciles cached Back and other-tab changes without reranking the
world; a revision guard prevents late reads overriding optimistic writes. Account changes
clear flags, and late mutations from the previous owner are ignored. Query failure does
not become an unsave; an unavailable account list offers retry instead of a false empty
state. The bounded V1 detail repository covers the current 26-record Vilnius corpus with
at most 100 public RPC results; expanding the corpus needs indexed slug/list pagination.

## Anonymous handoff

Save sends anonymous visitors to the established sign-in boundary with a validated
internal return path and a non-mutating `save=ready` hint. Returning users are explicitly
asked to select Save once; no automatic account mutation occurs. Sign-up carries the
same safe path through a 30-minute HttpOnly, SameSite=Lax callback-scoped cookie, consumed
after successful confirmation. Confirmation in another browser can safely fall back to
Explore; no arbitrary external redirect or mutation payload is accepted.

## Navigation ownership

Extend the existing native-history contract rather than adding a competing intercepted
route tree. Explore query state owns Lens, mode, selection and view; history owns sheet
depth. A deliberate durable-detail transition keeps the existing Explore tree mounted,
uses the canonical slug path, and retains the prior Explore URL in that history entry.
Back restores that exact query/sheet state. A direct/hard canonical URL renders a factual
standalone page without Mapbox or invented personalized reasons. This must be verified
through the one-map-init browser sequence before acceptance.

The selected Folio's normal permalink click calls native `pushState`; modified clicks
and copied URLs retain normal standalone navigation. There is no intercepted Next route
tree competing with the selected query or sheet state. In-place details continue to show
their actual precomputed ranking reasons; hard/direct details contain editorial facts and
traits only. Close/Back returns to the previous Explore history entry. Full/Partial/Peek
still belong to history, not account storage. A hard refresh intentionally starts the
standalone detail page without creating Mapbox. Re-entering Explore selects the canonical
slug, rather than assuming hidden spatial state exists in a new tab.

## Ranking integration

Current saved rows contribute the existing `.82` positive behavior value with `.75`
confidence and the existing `.08` base weight; explicit taste retains `.32`. Bounded
interaction-history replay excludes save/unsave rows and uses current saved state, so
old saves cannot persist as positive evidence after an unsave. The pure ranker also
cancels a save when a later unsave exists. Unsave is not dislike, and closing details
still emits no dismissal. No Save action calls `revalidatePath` or router refresh;
ranking changes only on subsequent ranking loads. No numeric match enters product UI.

## Checkpoint and blocker — 2026-09-04

Media-policy tests pass (3); the current full application suite passes (91); formatting,
lint, strict TypeScript and production build pass. No durable-save migration, action, account list, detail route or
save-behavior rank change is implemented yet. UI visual acceptance is still pending.

Docker Desktop startup fails with `initializing Ingest server` / cannot access
`C:/Users/edass/AppData/Local/Docker/run/sailor-ingest.sock`. The target is a zero-byte
reparse-point socket dated September 3. Starting the app and its CLI did not recover the
engine. The real supply script exits with `Local Supabase is unavailable`. Repairing
this host runtime file requires user direction; no factory reset or
Docker-data removal was attempted. The real PostGIS supply check must run before further
save implementation, followed by all database, real-session, browser and production gates.

## Recovery and implementation checkpoint — 2026-09-04

The preceding blocker is resolved. Docker reports engine 29.7.2; Supabase starts from
the preserved database volume on the new `553xx` project-local ports, avoiding the
Windows-reserved `54258–54357` range. The real PostGIS evaluation is now captured in
`artifacts/stage-9/supply-evaluation.json`: **8 → 26 eligible**, none blocked, eight exact
photos and eighteen no-photo layouts. Seven categories and all thirteen controlled
traits are represented. There are five active, fourteen outdoor, twelve quiet, two
experimental, two food-led and one night-friendly places. Profile membership now differs;
weights remain unchanged. Food, experimental and night-friendly supply remains thin.

The save migration, authenticated mutation boundary, optimistic controls, account list,
direct detail and native-history detail transition are implemented. The database suite
passes 136 assertions and real A/B/anonymous sessions prove concurrency, retries, no-ops,
ownership, private ledger and canonical event parity. Application tests pass 100 at this
checkpoint. Browser, visual, performance and final regression gates remain in progress.

## Reproduce verification

Use the preserved local Supabase stack (`pnpm db:start` if stopped), not a database reset.
The local test wrapper derives the running ports and ephemeral administration credentials;
ordinary test users still exercise publishable-key/session operations.

```powershell
pnpm format:check
pnpm lint
pnpm typecheck
pnpm test
pnpm db:test
pnpm db:lint
pnpm db:types:check
pnpm db:seed:check
pnpm db:parity
pnpm exec supabase db diff --local --schema public,private,ingest
pnpm test:auth:integration
pnpm test:onboarding:integration
pnpm test:ranking:integration
pnpm test:saved:integration
$env:STAGE9_REGRESSION='1'
$env:STAGE9_EVIDENCE_ROOT='artifacts/stage-9/reverification-2026-09-05'
node scripts/with-local-supabase.mjs exec playwright test --config=playwright.config.ts
pnpm test:e2e:auth
pnpm test:e2e:onboarding
pnpm test:e2e:ranking
pnpm test:e2e:saved
pnpm build
pnpm test:e2e:saved:production
```

`STAGE9_REGRESSION` sends earlier-stage rerun screenshots to the Stage 9 evidence directory
without rewriting accepted screenshots. `STAGE9_EVIDENCE_ROOT` selects a dated capture
directory for all Stage 9 evidence and earlier-stage reruns; use a new date for future runs.
Browser suites own port 3000 and run serially;
stop another local app server first. Production checks require the fresh build and validate
real `/explore`, canonical/invalid detail, private account, non-public review routes,
keyboard Save/refresh/Unsave, map continuity, private/no-store headers and 320px fallback.

## Final evidence — 2026-09-04

| Gate | Final result |
| --- | --- |
| Prettier / ESLint / strict TypeScript | Pass |
| Vitest application + ranking invariants | 102 tests, 19 files pass |
| pgTAP / RLS | 136 assertions, 6 files pass |
| Database lint / type / seed / fixture parity | Pass; 26 audited discoveries |
| Shadow schema replay (`db diff`) | No schema changes |
| Real-session integrations | Auth, onboarding, ranking and saves pass |
| Stage 4 / 6 / 7 / 8 browser regressions | 2 / 6 / 5 / 7 tests pass |
| Stage 9 development / production Chrome | 8 / 1 tests pass |
| Production build + real routes | Pass; public 200, invalid/review 404, private account |

The production flow verifies keyboard Save, durable refresh/Unsave, account contents,
one map initialization across in-place detail/Back, no Mapbox on direct detail, a 320px
layout without horizontal overflow, private/no-store responses, and zero page errors.
Mobile sheet evidence verifies visible 44×44 Save controls at 390×844, 320×720 and
844×390 across Peek/Partial/Full. These are local Chrome checks, not physical-device,
thermal, screen-reader or deployed Web Vitals certification.

Twenty warm local production measurements put the final-set saved-state read at
**10.79 ms median / 16.13 ms p95**. Full Explore HTML requests are **81.64 / 98.48 ms**
median/p95. The read timing excludes auth, ranking and browser round trip; the full HTTP
timing includes those server/request costs but not Mapbox/hydration. The behavior-enrichment
saved query and re-entry/focus reconciliation are separate batches, not per-Beacon calls.
Raw data lives in `artifacts/stage-9/saved-read-performance-production.json`; development
measurements and five-profile inspector timings remain separately labelled files.

Required visual compositions were inspected under `artifacts/stage-9/screenshots/`;
the numbered index, resolved test failures and local cold-map caveat are in
`STAGE_9_REPORT.md`. Earlier-stage rerun images use `artifacts/stage-9/regressions/`;
no original Stage 8 captures were replaced. The fallback, explicit post-auth prompt and
native-history/standalone-refresh tradeoff await owner acceptance. No Stage 10 work began.

## Adversarial reverification — 2026-09-05

Three independent audits covered save authorization/state, routing/media and ranking/
evidence. An inherited table-wide profile UPDATE grant allowed owner self-promotion;
`20260905001000` limits edits to display name/avatar. Six new pgTAP checks and real
authenticated requests prove denied promotion/creation and permitted owner renaming.
The database total is now **142 assertions across seven files**; types and seed remain
unchanged. The application suite remains **102 tests**.

All **29 browser tests** pass across Stage 4/6/7/8/9 and production. New Stage 9 assertions
prove Forward on the same canvas and mobile Full → detail → Back. A Stage 8 helper race
at the final question was fixed after the trace proved successful server persistence;
the entire seven-test ranking suite passed on rerun. No onboarding behavior changed.

Fresh evidence is isolated in `artifacts/stage-9/reverification-2026-09-05/`, preserving
September 4 evidence above. Its README indexes gates, inspected compositions, updated
production timings and limitations. `STAGE_9_REPORT.md` contains the current 26-item
handoff and separate Stage 9 commit scope. Preliminary Stage 10 decision notes are
preserved outside that commit, not implemented or silently discarded.

## Stage 10 regression boundary

Community work does not alter save ownership, the atomic `set_saved_place` RPC, optimistic
reconciliation, or the canonical `discovery_saved`/`discovery_unsaved` event meanings.
The standalone discovery page accepts community context as secondary content but still
initializes no Mapbox instance. Explore does not rerank or remount after a community write;
unsave remains cancellation of current positive state rather than dislike, and closing a
detail remains distinct from dismissal. Stage 10 reruns the Stage 9 development and
production suites before acceptance and keeps new captures under `artifacts/stage-10/`.
