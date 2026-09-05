# Stage 9 — Saved Places + Durable Discovery Details

Date: 2026-09-05. Stage 9 implementation, independent adversarial review and local
reverification complete; ready for product-owner visual acceptance. No Stage 10
implementation in this handoff. Detailed contract: `SAVED_PLACES.md`.

1. **Git.** Separate commit `Add Stage 9 saved places and durable discovery details`
   on `master`, based on `8eab591 Add Stage 8 recommendation engine`; no push.
   This report belongs to that commit (inspect `git log -1` for its hash). The preliminary
   Stage 10 D-030 notes and unrelated `.codex/config.toml` remain outside the commit.
   Original evidence is preserved; today's captures use
   `artifacts/stage-9/reverification-2026-09-05/`.
2. **Media eligibility.** D-028 supersedes the exact-photo hard gate with approved
   exact media or an explicit approved field-note presentation. Other gates remain.
3. **Rank version.** `vilnius-rank-v1.1`, with `vilnius-media-v2`. No factor-weight,
   confidence-prior, Lens, distance, diversity or threshold retuning.
4. **Supply before/after.** Real anonymous PostGIS evaluation: **8 → 26 eligible**
   out of 26 canonical verified places, measured before save implementation.
5. **Blocked places.** None in the current audited corpus. Future records are not
   automatically approved by the fallback allowlist.
6. **Supply findings.** Art 6, culture 2, food 2, history 6, nature 5, viewpoint 4,
   walk 1. All 13 controlled traits occur: active 5, architectural 11, art-led 8,
   atmospheric 4, experimental 2, food-led 2, historic 15, local 4, night-friendly 1,
   outdoor 14, quiet 12, social 4, unexpected 10. Profile membership now differs,
   not just order. Food, experimental and night-friendly breadth remains thin.
7. **Save model.** Private current-state `saved_places`, unique `(user_id, place_id)`,
   with `saved_at`, foreign keys and an owner/time index. Collections remain separate.
8. **Events.** Actual transitions atomically append `discovery_saved` or
   `discovery_unsaved`. No-op/retry requests create no duplicate behavioral event.
   Direct client inserts of these event types are denied.
9. **Mutation boundary.** Server Action → saved repository → authenticated
   `set_saved_place` RPC. Ownership comes from the validated session and `auth.uid()`,
   not browser `user_id`. No ordinary service-role client.
10. **Idempotency.** A private owner/operation ledger validates payload reuse and
    serializes mutations. An old Save retry after Unsave returns current state without
    resaving. Optimistic rollback retains the operation ID for an uncertain retry.
11. **RLS evidence.** 142 pgTAP assertions, including 22 save and six profile-privilege
    assertions, pass. The adversarial audit found an inherited profile UPDATE grant
    allowing self-promotion; the new migration permits only display-name/avatar edits.
    Real A/B/anonymous sessions additionally prove isolation, concurrent retry, no-op
    safety, hidden-content protection, private ledger and canonical event parity.
12. **Anonymous Save.** Browsing and reading remain public. Save enters the existing
    authentication boundary with a validated internal destination; no fake local save.
13. **Post-auth return.** Sign-in returns to the place with an explicit Save prompt,
    never an automatic mutation. Signup confirmation consumes a 30-minute HttpOnly,
    callback-scoped safe-return cookie. Another browser can fall back to Explore.
14. **Account Saved.** `/account/saved` is private, ordered newest-first with a stable
    tie-breaker, with open/remove actions, intentional empty state and retry state.
    Unpublished, removed, unverified, moderated-out or permanently closed content is
    omitted from normal reads.
15. **Detail URLs.** `/discoveries/[slug]` resolves canonical public content. Direct
    loads show facts, traits, rights/source context and Save without mounting Mapbox
    or inventing personalized reasons. Invalid/unavailable slugs return not-found.
16. **History.** Explore's explicit permalink uses native history while retaining
    the existing Explore tree and origin query. Back restores Lens/mode/selection/
    sheet context. Forward reopens the canonical detail on the same canvas; mobile
    Full → detail → Back restores Full. Modified clicks and hard loads use the standalone route.
17. **Map continuity.** Chrome verifies one initialization and the same canvas through
    select → Save → detail → Back → Lens → Journey. Save does not refresh/rerank Explore.
18. **Media presentation.** Eight exact photographs retain source, credit, license and
    exact-place metadata; eighteen records have an intentional no-photo field note.
    There are no production contextual photographs. The development contextual
    specimen is visibly labelled “not this place.” Broken images fall back honestly.
19. **Saved ranking signal.** Current saves feed the existing `.82` behavior value,
    `.75` confidence and `.08` behavior weight; explicit taste retains `.32`.
    Unsave removes that positive evidence and is not dislike. Ranking changes only
    on a subsequent ranking load. Numeric match scores remain development-only.
20. **Performance.** Final-set saved flags use one batched query, not one per Beacon.
    Re-entry/focus adds one reconciliation batch; ranking also reads current saves in
    a batch. Twenty local production samples measure **8.205 ms median / 11.84 ms p95**
    for the final-set saved read. Whole Explore HTML requests measure **75.64 / 85.78 ms**
    median/p95. This is not Mapbox/LCP or an isolated before/after cost for every new
    query. Raw readings:
    `artifacts/stage-9/reverification-2026-09-05/saved-read-performance-production.json`.
    September 4 measurements remain preserved in the original Stage 9 root.
21. **E2E.** All final suites pass: Stage 4 **2/2**, Stage 6 **6/6**, Stage 7 **5/5**,
    Stage 8 **7/7**, Stage 9 **8/8**, and production **1/1** — 29 tests total.
22. **Visual evidence.** `artifacts/stage-9/reverification-2026-09-05/screenshots/`:
    `01` unsaved desktop,
    `02` saved desktop, `03` map continuity, `04` Saved account, `05` empty,
    `06–07` anonymous/auth return, `08` exact direct detail, `09` no-photo detail,
    `10–12` mobile 390/320/844 and sheet states, `13` failed save/retry, `14-*`
    five ranking profiles, `15` review states, `16` signup return, `17` production
    320px fallback. Required compositions were visually inspected. Earlier-stage rerun images are separate in
    `artifacts/stage-9/reverification-2026-09-05/regressions/`; original September 4
    evidence remains unchanged at the Stage 9 root.
23. **Validation.** Current app suite: 102/102. Database: 142/142. Auth, onboarding,
    ranking and saved real-session integrations pass. Type/seed parity, 26-place
    fixture parity and database lint pass. Shadow schema replay reports no drift.
    Final repository formatting, ESLint, strict TypeScript, production build and real
    production-route checks pass. `production-routes.json` records public 200s,
    invalid/review 404s, private account authorization, durable Save/Unsave, one-map
    continuity, no Mapbox on direct detail, and zero production page errors.
24. **Limitations.** Small local corpus, not a hosted load test; no live opening
    status, realtime cross-tab saves, public collections or community contributions.
    Canonical detail lookup is bounded to 100 rows within 50 km and depends on approved
    presentation records; expansion requires indexed slug/paginated access. Operation
    ledger retention and production email/HTTPS/cookie rollout need operational review.
    Chrome/SwiftShader and semantic/touch checks are not a full physical-device or
    screen-reader certification.
25. **Owner review.** Accept the field-note composition, explicit post-auth Save
    prompt and standalone-on-refresh/native-history choice. Prioritize verified
    food/social, experimental and night-suitable supply. No new scoring priors are
    proposed. These are product acceptance questions, not requests to start Stage 10.
26. **Recommended next prompt — not executed.**

    > Read `AGENTS.md` and every file in `docs/`, especially `STAGE_9_REPORT.md`,
    > `SAVED_PLACES.md`, `DATA_MODEL.md`, and D-028/D-029. Begin Stage 10 only after
    > accepting the Stage 9 evidence. Build the minimum community submission/correction,
    > structured review, confirmation/report and moderator-queue primitives. Preserve
    > anonymous Explore, the persistent Mapbox/native-history contract, owner-only saves,
    > canonical event semantics, `vilnius-rank-v1.1`, honest media and explicit provenance.
    > Proposals must never directly publish or overwrite canonical records. Define RLS,
    > moderation transitions and audit evidence first. Do not add a social feed, ML,
    > route optimization, live-event ingestion, broad ranking changes or an Explore
    > redesign. Verify database, real-session, mobile/browser and production regressions.

## Verification notes

- September 5 independent Terra audits covered saves/security, routing/media and
  ranking/evidence. The primary agent reviewed and verified the narrow profile grant
  correction, then inspected actual Chrome captures. No redesign or new ranking priors.
- The initial September 5 Stage 8 run passed 6/7. Trace inspection showed the final
  revision POST succeeded (HTTP 200, completed state, all ten answers); two separate
  locator reads raced with the question unmount. The helper now reads one DOM snapshot.
  The full suite was rerun, not merely the failed assertion. No onboarding code changed.
- The September 5 local stack resumed through ordinary Docker startup with its existing
  volume. The privilege migration was applied incrementally; no reset or data deletion.
- Production verification logged a closed destination stream during navigation; browser page
  errors remained empty and route/persistence checks passed. This is not a claim of
  warning-free server logs. Existing Node/terminal warnings are also not suppressed.
- September 4 Docker recovery was performed by the user. The stack resumed from its existing volume;
  no factory reset, database reset or volume deletion was performed. Windows-reserved
  `543xx` ports required the documented project-local `553xx` port change.
- A signup test caught return-cookie deletion being lost alongside session-cookie writes.
  Deleting through the same mutable cookie store fixed it; confirmation now consumes it.
- The cached-navigation test now waits for its destination URL before clicking. This
  avoids acting on an outgoing route during the transition; Back then reconciles saves.
- The Stage 7 real-session test previously asserted chronological results from an
  unordered SELECT. It now explicitly orders by revision; no onboarding behavior changed.
- The network-failure test deliberately aborts the Save request and then proves retry.
  Some rapid test navigations also cancel outstanding reads (`ECONNRESET` in next dev).
  Successful subsequent requests and zero production page errors distinguish these
  cancellations from an application outage.
- Development Next.js replaces cache headers with `no-cache, must-revalidate`.
  Private/no-store behavior is checked separately against the production build.
- The older auth suite twice exceeded its generic 12-second cold-map assertion.
  Its dedicated readiness wait now uses the Stage 9 30-second functional ceiling;
  the rerun passes with one adapter initialization measured at 6,061 ms, excluding
  earlier page loading. See `regressions/stage-6/cold-map-readiness.json`. This is
  a disclosed local cold-start limitation, not a speed-budget pass or a map redesign.
  The September 5 rerun measured 5,467 ms with one initialization, recorded separately
  in `reverification-2026-09-05/regressions/stage-6/cold-map-readiness.json`.
