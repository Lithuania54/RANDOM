# Stage 12 Final Report

Stage 12 evaluates the existing Vilnius V1. It does not authorize Stage 13 or any post-V1
feature work. Local engineering evidence is separated from public-launch approval.

## 1. Git commit and status

The audit began from clean commit `1882706 Add Stage 11 place story foundations`. The Stage 12
release-hardening commit and final clean-tree status are recorded at handoff.

## 2. Release recommendation

**READY AFTER MANUAL GATES.** No known code-level release blocker remains, but real people
must not be onboarded until the exact deployment/manual gates in item 32 are closed.

## 3. Blocker, high, and medium risks

Code-level blockers: none known. External blockers cover deployed HTTPS/auth/email, Mapbox
token restriction, physical phones, and human launch-content ownership. High risks needing
deployment/manual proof cover assistive technology, field performance, hosted backup/restore,
monitoring, privacy/deletion operations, Supabase settings, and edge abuse controls. Medium
risks and accepted limitations are tracked in `RELEASE_READINESS.md`.

## 4. Security findings and fixes

Stage 12 closed public profile enumeration, inherited raw workflow DML, unbounded command
shapes, recovery-flow ambiguity, stale public-story fallback, and missing cache/header/error
boundaries. XSS, CSRF, SSRF, cache isolation, user-content, and external URL paths were reviewed;
release verification no longer forwards fixed CLI arguments through a Windows shell.

## 5. RLS findings

All 23 public tables have RLS. pgTAP independently covers anonymous, owner, other user,
moderator, and service/admin behavior, including raw-DML denial and private-record
non-disclosure.

## 6. Privileged-function audit

All 29 live `SECURITY DEFINER` functions use an empty fixed `search_path`, schema-qualified
objects, no dynamic SQL, and role-appropriate execute grants. Browser-callable wrappers derive
the actor from `auth.uid()` and validate bounded input.

## 7. Secret and token findings

A local-only `.env.local` value was found using a service-role JWT under a `NEXT_PUBLIC_` name.
It was replaced with the current local publishable key and every client artifact was rebuilt.
The new `pnpm security:scan` gate checks credential shapes and decodes JWT candidates; its final
run found zero privileged credentials across 685 tracked and 59 built-client files. Production
origin/scope restriction still needs hosted proof.

## 8. CSP and header policy

The tested policy permits only self plus required Mapbox/Supabase/image/worker endpoints and
sets strict referrer, permissions, MIME, and frame controls. HSTS ships in production mode;
`upgrade-insecure-requests` is added only when `NEXT_PUBLIC_SITE_URL` explicitly uses HTTPS, so
the local HTTP verification origin remains functional.

## 9. Privacy and data inventory

Identity/profile, taste/onboarding, interaction, Saved/story, community/report, moderator, and
audit data have documented purpose, visibility, sensitivity, and deletion implications.
Geolocation is transient; recommendation storage uses only a fixed city-level anchor.

## 10. Analytics findings

Recommendation events are actor-bound, allowlisted, bounded, idempotent, and rate-capped. They
exclude raw taste vectors, report content, and precise coordinates. Redacted Web Vitals are
opt-in and remain disabled until purpose, retention, processor, and notice are approved.

## 11. Account-deletion decision

V1 uses a documented operator-run workflow. An owner-only database function prepares domain
deletion and clears nullable staff references; a verified operator then deletes the Auth
identity. Retained pseudonymous audit history requires an approved legal/retention basis.

## 12. Performance budgets and results

Budgets were fixed before tuning: TTFB ≤800 ms, Explore JS ≤750 KiB, desktop/mobile map ready
≤4/8 s, responsive images ≤350 KiB, p75 LCP/INP/CLS ≤2.5 s/200 ms/0.10, and post-ready long
tasks ≤5. Desktop measured 39.9 ms TTFB, 748,348 transferred JS bytes, 548 ms LCP, 0 CLS,
2,835 ms map readiness, and nine post-ready long tasks; no qualifying INP occurred. Constrained
mobile measured 41.4 ms TTFB, 748,348 JS bytes, an 18,860-byte largest image, 2,932 ms LCP,
368 ms INP, 0.00072 CLS, and 5,281 ms map readiness. Mobile LCP/INP and desktop long tasks missed
their provisional targets and remain explicit deployment/performance-owner gates.

## 13. Web Vitals evidence

Chrome production-build labs capture LCP, INP, and CLS at 1440×900 and at 390×844 with 4× CPU,
150 ms latency, 1.6 Mbps down, and 750 Kbps up. These are single-run lab observations, not field
p75 or physical-device evidence. Desktop LCP/CLS passed and produced no INP sample; constrained
LCP/INP missed the field targets while CLS passed.

## 14. Mapbox and mobile performance

Explore retains exactly one persistent map instance. Constrained narrow clients downgrade to
the existing low tier and disable 3D/terrain; desktop defaults to medium. A 15-second readiness
watchdog prevents a permanently loading map and preserves the semantic index on failure. Final
map readiness was 2,835 ms desktop and 5,281 ms under the constrained mobile profile.

## 15. Accessibility findings

Automated coverage verifies landmarks, headings, labels/errors/live regions, skip navigation,
focus entry/return, 44 px controls, textual map alternatives, ordered route content, reduced
motion, reflow, and six representative 4.5:1 contrast states. NVDA/VoiceOver, high contrast,
and final keyboard/zoom acceptance remain human gates.

## 16. Browser matrix

The production compatibility journey passes Chrome, Edge, Playwright Firefox, and Playwright
WebKit for Explore/Mapbox, touch selection, Back, auth forms, HTTPS event links, civil time,
overflow, focus return, and page errors: 4/4 projects passed. Playwright WebKit is not Safari
certification.

## 17. Physical-device tests performed

None. No iPhone Safari, Android Chrome, macOS Safari, thermal, memory, real gesture, or sustained
mobile session is claimed. The required matrix is in `RELEASE_READINESS.md`.

## 18. Backup result

An ACL-preserving full local custom dump was produced: 811,616 bytes, SHA-256
`840993CA5B1A7569087CF84802BEF934E96918B105FF8B9AD91DA53F19C188D4`. It was treated as secret
material and deleted after the drill.

## 19. Restore result

The dump restored successfully into an isolated disposable database without resetting the
active database. Migration/content/user counts, PostGIS 3.3.7, 23/23 RLS tables, anonymous story
reads, and profile denial matched; all disposable artifacts were removed.

## 20. Rollback strategy

Roll back the application artifact when the schema remains compatible. Stop deployment and use
a reviewed corrective forward migration for database defects. Unpublish bad content, restore
known ranking/config, and isolate/rotate auth material as appropriate. Restore data only for
destructive corruption with explicit RPO-loss acceptance.

## 21. Observability and monitoring

Dependency-free liveness, narrow database readiness, generic structured server logs, and opt-in
redacted Web Vitals exist. Launch requires an approved provider, redaction/retention policy,
synthetic checks, named owner, on-call route, and tested delivery.

## 22. Alerting

The runbook defines provisional readiness, 5xx, backup, Web Vitals, mutation, Mapbox, and
moderation-age thresholds with low-volume visibility. Thresholds require post-launch tuning,
but alert ownership and delivery testing are pre-launch gates.

## 23. Cost guardrails

Supabase compute/storage/Auth/egress, Mapbox loads/API, Vercel compute/bandwidth/images, email,
and monitoring volume are the drivers. Configure provider usage/spend alerts, quotas, token
restrictions, backup limits, and retention caps; no bill is invented without plans and traffic.

## 24. Dependency audit

`pnpm audit --prod` reports no known vulnerability. The six direct runtime packages remain
deliberately pinned; React and Mapbox each resolve once. Node requires ≥22 and CI uses Node 22.
No release-relevant mass upgrade is justified.

## 25. Abuse-control readiness

Database idempotency, revision checks, actor locks, and quotas cover high-value invariants, but
do not stop network abuse. Hosted identity/IP controls for auth, analytics, Saved, collections,
community mutations, votes, and moderation are required before public launch.

## 26. Degraded and error behavior

Mapbox/token/WebGL failure exposes the semantic ranked index. Public data outages use generic
error UI rather than false 404s or unpublished fixtures. Auth and mutation errors avoid raw
provider detail and preserve retry-safe state where supported.

## 27. Content audit

Database invariants cover 26 canonical places, 26 photos, 92 traits, one editorial collection,
one authored route, and one event. Slugs, publication/moderation, provenance, route semantics,
event zone, source/booking HTTPS, image metadata, and unsupported opening-hours claims were
audited. Human factual and rights approval remains mandatory.

## 28. Freshness and event-expiry policy

Landmarks are annual; operating/access and source/media links quarterly; events weekly within
60 days and daily within seven days. Stale dynamic claims are hidden or labelled. The marathon
ends `2026-09-13T15:00:00Z`, derives past status from its instant/`Europe/Vilnius`, and retains
historical evidence.

## 29. Human signoffs required

Named content, product, security/privacy/legal, operations/on-call, moderator, accessibility,
and performance owners must sign their checklists. All 26 places plus the collection, route,
and event remain explicitly Pending; automation did not fabricate approval.

## 30. Deployment configuration remaining

Configure the Supabase project/plan/region, redirects, SMTP/templates, HTTPS/domain/cookies,
Mapbox token, production environment values, moderator assignments, edge limits, backups/PITR,
monitoring/alerts, spend caps, privacy/terms/retention/deletion channel, and protected CI rules.

## 31. Final test totals

The authoritative final pass is green: Prettier, zero-warning ESLint, strict TypeScript, and the
production build; 26 Vitest files / 132 tests; 10 pgTAP files / 242 assertions; zero database lint
errors; current generated types and seed; 26-record fixture/database parity; 15 migrations replayed
from zero with no schema diff; six real-session integration suites; 12/12 Chrome production flows;
and 4/4 Chrome, Edge, Firefox, and WebKit compatibility journeys. The real `/explore` route and
all canonical public story routes returned 200, missing/private records returned 404, and all ten
development-review routes returned 404 in production.

## 32. Exact remaining public-release blockers

Deployed HTTPS/auth/email evidence; exact-origin/minimum-scope Mapbox token; hosted backup/PITR
and isolated restore; monitoring, alert delivery, and on-call; edge abuse controls; approved
privacy/retention/deletion process; named moderator/content/operations owners; every content row
signed; NVDA/VoiceOver and keyboard/zoom; physical iPhone Safari and Android Chrome; deployed
field-performance acceptance; and one successful protected-branch deployment/rollback rehearsal.

## 33. Recommended deployment sequence

Assign owners and approve policy → configure hosted Supabase/SMTP/Mapbox/HTTPS/limits/backups/
monitoring → run protected CI → migrate staging → deploy staging → execute full smoke, auth,
accessibility, device, content, performance, alert, restore, and rollback checks → resolve every
item 32 gate → approve the release → migrate production → deploy immutable app artifact → verify
health and critical journeys → watch errors, costs, and content freshness.
