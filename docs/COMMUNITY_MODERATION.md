# Stage 10 — Community primitives and moderation

Status: implementation and local verification complete on 2026-09-06; ready for product-
owner review. Baseline `ae42a86` is accepted.
The unrelated `.codex/config.toml` stays outside the stage commit. D-031 supersedes
the preliminary D-030 expansion scope without erasing its history.

## Architecture and scope

Use existing `submissions`, `reviews`, `review_traits`, `submission_votes`, and `reports`.
`community_command` owns validated authenticated writes; `community_read` constructs
minimal audience-specific DTOs. Server Actions validate again and use only publishable
key plus caller session. Raw client community DML and raw report/moderation reads are
revoked. RLS remains enabled. No privileged key is used by ordinary product requests.

Private moderator membership is independent of `profiles.contributor_status`; the Stage 9
column-privilege fix remains. Each moderator RPC independently checks active membership.
The application cannot grant membership. Self-adjudication is denied.

## State machines

| Item | Author/user | Moderator |
| --- | --- | --- |
| Submission | Create valid draft or submit; edit draft/needs_changes; withdraw draft/submitted/needs_changes | submitted → under_review → needs_changes/rejected/accepted_for_curation |
| Review | Submit pending; edit pending/published/rejected → pending; withdraw | pending → published/rejected; published → hidden; hidden → published |
| Report | Create one private report per supported target | open → under_review → resolved/dismissed |
| Vote | One current support/challenge per eligible proposal; deliberate change/retraction | Evidence only, never a workflow transition |

Accepted-for-curation, rejected and withdrawn proposals are terminal. No `applied` state
or canonical mutation exists in Stage 10. Same-operation retries are remembered; changed
payload reuse is rejected. Item revisions prevent stale overwrites. Author edits cannot
silently change a submission under active review or keep edited review text published.
Consequential edits/transitions retain private append-only actor/action/state/revision
history. Moderator notes are private; requested author changes use separate explicit copy.

## Proposals, geography and correction safety

New-place proposals contain a bounded name, category, summary, address/context, deliberate
map point, reason and 1–3 external evidence URLs. The form does not expose canonical
verification, publication, confidence or provenance fields. Longitude 25.0–25.5 and latitude
54.55–54.85 define the current Vilnius proposal envelope, not a new geographic expansion.
Duplicate warnings compare nearby/name-similar canonical records and visible proposals;
they never merge records or disclose another author's private draft.

Corrections target a currently visible canonical place and whitelist name, summary,
address, category, operating status and optional point. The database derives base values;
the browser cannot supply authoritative snapshots. Moderator detail compares proposed,
base and current values. Stale bases cannot be accepted; request changes and explicit
resubmission are required. Acceptance stores evidence for later curation and never writes
places, source records, source links, traits or media.

## Reviews and public context

Keep the existing overall scalar internally at 0/.5/1 with verbal per-review labels
“Not for me”, “Mixed”, “Worth the visit”. Optional dimensions `quiet`, `atmospheric`,
`unexpected` use -1/0/1 personal observations, not authoritative category traits.
Optional text and visit-month context explain conditions; no accessibility scalar or
star interface is introduced. One author/place review is revised rather than duplicated.

Only published reviews of visible places enter the public projection, with minimal
display-name attribution and true sample count. No averages or consensus labels are
shown at any sample size. Empty community state is honest. Canonical editorial content
stays primary; contribution/correction/report entry points sit below durable detail.
Explore, its Folio, native history, Mapbox lifecycle and ranking priors remain untouched.
Community writes do not refresh/rerank Explore. Successful reviews atomically emit
`review_submitted`; vote/report/moderation activity stays out of user-place analytics.

## Visibility, privacy and abuse

Only moderator-opened new-place proposals are available to other authenticated users
for support/challenge; private drafts and all corrections stay owner/moderator-only.
Authors cannot vote on their own proposals. Votes never authorize publication.
Reports support visible places, published reviews and accessible proposals, with bounded
reasons/details. Reporter status excludes private resolution notes and moderator identity.
Public content and evidence links are untrusted text; React escaping remains intact.
Evidence URLs require bounded public-host HTTPS without credentials, local hosts or IPs.
They are links, not verified provenance or automatic fetch targets. No uploads, HTML or
Markdown execution, scraper, storage bucket or user-media publication path is added.

The database serializes actor operations, checks expected item revisions, remembers
operation IDs and bounds new submissions/reviews/reports and votes per account. These
are local transactionally enforced controls, not a claim of deployed anti-bot coverage.
Deployment still requires moderator provisioning/revocation procedures, identity/IP abuse
controls, HTTPS/session/email validation, moderation staffing, retention/privacy policy
and monitoring. Test accounts/content remain isolated from canonical production seed.

## Verification plan

Extend pgTAP and real A/B/anonymous/moderator sessions for owner isolation, raw DML denial,
role self-promotion, invalid transitions, report/note privacy, event forgery, quotas,
duplicate/replayed requests, stale corrections and append-only history. Unit tests cover
validation, diffs, duplicate hints and verbal review semantics. Real Chrome flows cover
proposal, correction, review, vote, report, moderation, attacks, auth return, 390/320px
forms and unchanged Explore/Save/Back/Journey. Development specimens are not production
content and must return not-found in production.

Before completion run formatting, lint, strict TypeScript, app tests, database tests/lint,
generated type/seed/parity and shadow-schema checks, real-session integrations, Stage
4/6/7/8/9 regressions, Stage 10 E2E, production build/routes and visual inspection.
Record exact results and evidence here; only then create one separate Stage 10 commit.

## Final local evidence — 2026-09-06

Prettier, ESLint, strict TypeScript and the production build pass. The application suite is
110 tests across 20 files. Database lint, generated types, seed parity and shadow migration
replay pass with no drift; pgTAP is 181 assertions across eight files, including 43 Stage 10
security/workflow assertions. Auth, onboarding, ranking, saved and community real-session
integrations all pass.

Thirty-two browser tests pass: Stage 4 (2), Stage 6 (6), Stage 7 (5), Stage 8 (7), Stage 9
development (8), Stage 9 production (1), Stage 10 development (2) and Stage 10 production
(1). The Stage 8 paired-profile check required a 30-second rather than 15-second external
Mapbox readiness allowance; its ranking assertions and readiness requirement remain intact.
Ten Stage 10 screenshots were recaptured and visually inspected after correcting initial
map-ready timing and moderator-form layout. Production returns 200 for Explore/detail and
404 for the community review specimen, invalid report target and ordinary-member moderator
route, with no page errors. Exact results, performance labels and owner decisions are in
`STAGE_10_REPORT.md`; raw evidence is indexed in `artifacts/stage-10/README.md`.

## Stage 12 release hardening — 2026-09-08

The browser-callable community command is now a small security-definer wrapper that derives the
actor, serializes concurrent actor commands, and delegates to a private implementation. The
underlying function and helper tables have no ordinary execute/DML grants. Existing payload,
HTTPS-evidence, geography, workflow, quota, revision, and idempotency validation remains intact.
No server fetches evidence URLs and React renders submitted text as escaped text.

Anonymous profile enumeration is removed; public attribution is returned only in community read
projections. Manual account deletion removes authored reviews/submissions/votes/reports and role
assignment while retaining only policy-approved pseudonymous audit history. Hosted edge limits,
moderator staffing, oldest-queue alerts, privacy retention, and content-owner signoff remain public
release gates.
