# Stage 10 — Community Primitives and Moderation Report

Status: locally complete on 2026-09-06 and ready for product-owner review. Stage 9 commit
`ae42a86` was the baseline. Stage 11 has not begun.

## 1–6. Repository, schema and submissions

1. **Git commit/status.** Stage 10 is one isolated commit based on `ae42a86`; the exact
   hash is reported after commit. Unrelated `.codex/` configuration is excluded.
2. **Schema changes.** Migration `20260905001100_community_moderation.sql` extends the
   five existing community relations and adds private moderator membership, operation
   idempotency and immutable audit history. It adds no canonical-application function.
3. **Submission types.** `new_place` and `place_correction` are the only types.
4. **Submission state machine.** Authors create `draft`/`submitted`, may edit only
   `draft`/`needs_changes`, and may withdraw before review. Moderators move `submitted →
   under_review → needs_changes | rejected | accepted_for_curation`. Terminal evidence is
   immutable; self-moderation is denied.
5. **Correction representation.** A whitelist holds changed name, category, editorial
   summary, address, operating status and optional point, plus reason/evidence. Moderator
   detail compares base, current and proposed values; no generic row replacement exists.
6. **Stale-proposal strategy.** The database derives and stores the canonical base snapshot.
   Meaningful drift blocks acceptance; a request-changes/resubmission cycle is required.

## 7–16. Reviews, votes, reports and moderation

7. **Review model.** One current review per author/place, with a discrete assessment,
   optional body/visit context/month, revision and moderation lifecycle. Published edits
   return to `pending`; withdrawal retains history.
8. **Structured dimensions.** Only `quiet`, `atmospheric` and `unexpected`, each `-1/0/1`,
   are accepted as personal observations. They do not overwrite canonical traits.
9. **Vote semantics.** One current `support` or `challenge` per eligible proposal/user;
   change and retraction replace current evidence. Votes never transition or publish it.
10. **Self-vote decision.** Authors cannot vote on their own proposal because submission
    already expresses support.
11. **Report model/privacy.** Members can report visible places, published reviews or
    accessible proposals with a structured reason and bounded details. Only limited own
    status returns to the reporter; other reporters, moderator identity/notes and private
    investigation content never do.
12. **Moderator authority.** Active membership in `private.moderator_accounts`, maintained
    through trusted administration, is required inside every moderator database command.
    It is unrelated to client-editable profile fields.
13. **Moderator queue.** `/moderate` provides compact submission/review/report rows;
    details resolve author, target, proposal differences, evidence, votes and full history.
14. **Canonical application.** Acceptance is deliberately `accepted_for_curation`. There
    is no Apply button/RPC and no write to places, provenance, traits, sources or media.
15. **Provenance.** Proposal ID, author, evidence references, base snapshot, decision actor,
    note, timestamp and revision remain linked in the proposal/audit records.
16. **Audit history.** Consequential creates, edits, withdrawals and moderation transitions
    append actor/action/previous/next/revision/content records. UPDATE, DELETE and TRUNCATE
    on audit history are rejected, including for trusted maintenance roles.

## 17–22. Security and product boundaries

17. **RLS evidence.** The 181-assertion pgTAP suite (43 Stage 10 assertions) passes owner,
    other-member, anonymous, moderator and service-maintenance boundaries, raw DML denial,
    state constraints, uniqueness, event forgery, canonical immutability and audit append-only.
18. **Real-session attacks.** A/B/anonymous/moderator sessions prove cross-user mutation
    denial, anonymous denial, normal-user moderator-RPC denial, self-promotion denial,
    operation collision handling, private report/note isolation and canonical write denial.
19. **Input/media validation.** TypeScript and SQL independently enforce UUID, enum, length,
    JSON type, Vilnius envelope and supported-field rules. Evidence accepts 1–3 bounded
    public-host HTTPS URLs without credentials, ports, IP/local/reserved hosts. URLs are not
    scraped. No upload or user-media publication surface was added.
20. **Abuse controls.** Unique review/vote/report constraints, expected revisions and an
    actor-scoped operation ledger prevent retry inflation. Transactional quotas bound all
    commands and more tightly bound save/review/report activity. Deployment identity/IP
    controls remain explicitly unresolved.
21. **Public presentation.** Canonical editorial content stays primary. Secondary content
    says “Community review” or “Suggested …”, shows true sample counts, avoids averages and
    renders an honest empty state. React escapes all text; no HTML/Markdown execution exists.
22. **Ranking/community boundary.** `vilnius-rank-v1.1`, eligibility, factors, priors,
    reasons and exploration are unchanged. Reviews/votes are not rank or canonical-trait inputs.

## 23–29. Verification, limitations and handoff

23. **E2E.** Two Stage 10 development tests cover flows A–G plus 390/320 px and the
    development specimens. One production test covers public/member/moderator routes,
    private/no-store, invalid target, zero-map detail and production review-route exclusion.
24. **Visual evidence.** Ten inspected captures under `artifacts/stage-10/screenshots/`
    cover complete proposal/map, moderator comparison/actions, challenge evidence,
    field-level correction, one-review low-volume context, private report audit, 390/320 px
    contribution, 320 px review and all development states. No horizontal overflow or
    overlapping controls remained after recapture.
25. **Regression results.** Formatting, ESLint, strict TypeScript, 110 application tests,
    181 database assertions, database lint, type/seed/parity and shadow replay pass. Five
    real-session suites pass. Browser suites pass Stage 4: 2, Stage 6: 6, Stage 7: 5,
    Stage 8: 7, Stage 9 development: 8, Stage 9 production: 1, Stage 10 development: 2,
    Stage 10 production: 1—32 total. The fresh Next.js production build passes.
26. **Performance.** Five local development detail requests measured 134.36 ms median and
    153.51 ms maximum browser round trip. The regression production run measured saved-read
    9.335/12.14 ms median/p95 and full Explore HTTP 75.295/81.92 ms. These are local
    measurements, not deployed or physical-device claims.
27. **Deployment requirements.** Define moderator provisioning/revocation and staffing;
    deploy identity/IP abuse controls, monitoring/alerts, audit backup/retention, privacy and
    evidence-link policy; verify production token restrictions, email/session configuration,
    screen reader, contrast, physical mobile/thermal behavior and deployed Web Vitals.
28. **Approval requested.** Confirm the accepted-for-curation boundary, private allowlist,
    no-upload external-link model, review labels/dimensions, other-user proposal visibility
    only under active review, no public aggregates and the deployment requirements above.
29. **Exact Stage 11 recommendation.** Do not begin automatically. After Stage 10 owner
    acceptance, authorize a separate Stage 11 request limited to collections, authored
    routes and event foundations. Start it with a fresh schema/URL/provenance audit; preserve
    D-031, canonical moderation, anonymous Explore, ranking, saves and one-Mapbox history;
    do not add feeds, collaboration, route optimization or broad event aggregation.

## Evidence index

- `COMMUNITY_MODERATION.md`: durable architecture, permissions and limitations.
- `artifacts/stage-10/README.md`: screenshots, route evidence, timings and regressions.
- `supabase/tests/080_community_moderation.test.sql`: database security/state proof.
- `scripts/verify-community-integration.ts`: real-session authority/attack proof.
- `tests/e2e/stage10/`: development and production browser proof.
