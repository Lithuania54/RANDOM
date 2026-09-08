# Stage 12 Release Readiness

Status: local engineering audit complete on 2026-09-08 from clean baseline `1882706`.
Recommendation: **READY AFTER MANUAL GATES**. Engineering completion is not public-release
approval.

## Working release-risk register

This register was created before Stage 12 code changes. Severity describes release
impact, not implementation size. Evidence and disposition will be updated in place; an
unverified control never becomes a pass by assumption.

| ID | Severity | Risk / current evidence | Required disposition | Status |
| --- | --- | --- | --- | --- |
| R-01 | Blocker | No deployed production-like environment, domain, HTTPS cookie, redirect, or real-email evidence exists. | Validate the actual release environment and retain sanitized evidence. | External gate |
| R-02 | Blocker | Production Mapbox public-token origin restrictions are not evidenced. | Restrict the token to exact release origins and verify unauthorized-origin denial. | External gate |
| R-03 | Blocker | No physical mid-range mobile thermal, memory, responsiveness, or sustained-map session has been run. | Complete and sign the device worksheet against explicit budgets. | Manual gate |
| R-04 | Blocker | No named Vilnius content owner has signed the launch corpus, event source, attribution, or expiry rules. | Review every launch record and record owner/date/result. | Manual gate |
| R-05 | High | Screen-reader journeys and final manual keyboard/focus checks are not certified. | Run NVDA/VoiceOver coverage for anonymous Explore, auth, Save, contribution, and story pages. | Manual gate |
| R-06 | High | Local lab budgets exist; constrained Chrome measured LCP/INP above field targets, and no deployed p75 exists. | Keep adaptive low-detail map behavior, collect deployed RUM, and obtain performance-owner acceptance. | Deployment gate |
| R-07 | High | A dependency-aware CSP/header policy is implemented and passes production-route checks. | Reverify byte-for-byte on deployed HTTPS; adopt nonces later if a measured need justifies it. | Locally closed |
| R-08 | High | Liveness/readiness and opt-in redacted Web Vitals exist; no approved hosted error/alert provider or owner exists. | Configure provider, routing, retention, and synthetic checks. | Deployment gate |
| R-09 | High | ACL-preserving local backup and isolated restore passed with matching data/RLS/PostGIS; hosted backup/PITR is not certified. | Configure hosted backups and perform the first isolated hosted restore. | Deployment gate |
| R-10 | High | Manual deletion preparation is tested; retention, public privacy notice, legal review, and request owner remain unset. | Approve policy and runbook before accepting real accounts. | Manual gate |
| R-11 | High | `.github/workflows/release-gates.yml` enforces clean static/build and local Supabase gates. | Observe one successful protected-branch run. | Locally closed |
| R-12 | High | Production Supabase network, SMTP/template, redirect, abuse, and moderator provisioning settings are not evidenced by local config. | Complete the production configuration checklist with owners and screenshots/exports that contain no secrets. | External gate |
| R-13 | Medium | Frozen runtime graph has six direct packages; production audit found no known vulnerability or duplicate React/Mapbox version. | Monitor advisories; upgrade only through tested release work. | Closed |
| R-14 | Medium | Chrome/Edge plus Playwright Firefox/WebKit pass the local production compatibility journey; real Safari/iOS remains unknown. | Complete the physical-device worksheet and deployed browser spot checks. | Local matrix closed; manual gate |
| R-15 | Medium | Freshness cadence, stale behavior, event expiry, and link exceptions are documented; owner signoff is absent. | Assign content/moderation owners and sign every launch record. | Manual gate |
| R-16 | Medium | Mapbox outage retains the semantic index; public repository failures use generic error UI and no stale unpublished fallback. | Verify Supabase/auth/image outages in deployed monitoring. | Locally closed |
| R-17 | Medium | Recommendation events are allowlisted/minimized; technical Web Vitals is opt-in and otherwise 404. | Approve purpose/retention/privacy text before enabling telemetry. | Manual gate |
| R-18 | Medium | Actor locks, optimistic revisions, idempotency, quotas, and raw-DML denial are tested. | Add platform identity/IP controls and tune from production traffic. | Deployment gate |

## Release policy

- `READY` requires every blocker closed and every high risk closed or explicitly accepted
  by the named product/security/operations owner.
- `READY AFTER MANUAL GATES` is permitted only when the codebase is green and remaining
  blockers require deployed configuration, physical hardware, or human content review.
- `NOT READY` applies when a blocker is reproducible in code/data or a required control has
  no safe operational owner.
- Stage 12 may harden the existing V1 only. It does not authorize Stage 4+, recommendation
  V2, ML, embeddings, pgvector, collaboration, social feeds, route optimization, event
  aggregation/scraping, Spline, or an Explore redesign.

## Performance budgets

These provisional V1 budgets were fixed before the production measurements below. Web
Vitals are field targets at the 75th percentile; local browser values are lab evidence only.

| Layer | Release budget |
| --- | --- |
| Network / server | Initial HTML TTFB <= 800 ms in the production-like lab; critical public detail responses <= 500 ms p95 locally. |
| Web Vitals | LCP <= 2.5 s, INP <= 200 ms, CLS <= 0.10 at p75 once deployed RUM is enabled. |
| JavaScript | Explore initial transferred JS <= 750 KB compressed; no review-only route chunk requested by production Explore. |
| Mapbox | Exactly one instance; meaningful ready <= 4 s desktop and <= 8 s in the constrained mobile lab. |
| Ranking / data | candidate retrieval <= 250 ms p95; personalized Explore <= 400 ms p95; Saved-state read <= 150 ms p95. |
| Images | Responsive image delivery; no initial responsive image response above 350 KB; below-fold story media remains lazy. |
| Interaction | Lens, selection, Back/Forward, and sheet response <= 200 ms lab; no sustained burst of >5 long tasks over 50 ms after readiness. |
| Layout | No horizontal overflow at 320, 390, 768, 1024, or 1440 px; short-landscape shell uses the actual viewport height. |

## Audit trail

- 2026-09-07: register opened before code changes; baseline status and route/config inventory
  confirmed. Initial items reflect documented Stage 3–11 limitations plus repository-level
  gaps visible in the clean tree.
- 2026-09-08: code-level security, accessibility, error, health, telemetry, SEO, CI, and
  constrained-map mitigations implemented. A real backup/restore drill completed without
  resetting the active database. Final regression and manual/deployed gates remain distinct.
- 2026-09-08: WebKit traced a local-harness CSP incompatibility: production-mode
  `upgrade-insecure-requests` rewrote the HTTP test origin's client assets to unavailable HTTPS.
  The directive is now conditional on an explicitly HTTPS `NEXT_PUBLIC_SITE_URL`; all four local
  browser projects pass while deployed HTTPS remains required.
- 2026-09-08: production E2E exposed a local service-role JWT incorrectly placed in a
  `NEXT_PUBLIC_` value. The ignored local value was replaced with the current publishable key,
  browser artifacts were rebuilt, and a JWT-aware tracked/client scan became a CI gate. WebKit
  also required the initiating element, rather than click focus, for reliable Back focus return.
- 2026-09-08: the final authoritative regression passed every local gate: 132 application tests,
  242 pgTAP assertions, six real-session suites, 12 Chrome release flows, and four browser-engine
  journeys. Remaining work is exclusively the documented manual/deployed release gates.

## Release scope and route inventory

The release is the existing Vilnius-first V1: world → discovery → reason → community context →
Saved/collections/routes/events. It includes `/`, `/explore`, sign-up/sign-in/recovery/reset,
account/taste/Saved/collections, discovery detail, public collection/route/event, contribution,
review/correction/report, proposal editing, and moderator routes. Authentication does not gate
anonymous Explore. D-032 and all Stage 0–11 scope decisions remain unchanged.

Production proxy checks return 404 for every `/design-review/*` route. The build still contains
those historical route modules, but they are neither linked nor reachable in production; removing
the Stage 1–11 evidence is out of scope. Invalid public records, private stories, and ordinary-user
moderator access use intentional 404/redirect/denial behavior without existence disclosure.

The final release browser configuration selects 12 production-build tests: the six Stage 12
route/accessibility/degraded/performance checks plus one proven real-session flow for signup,
onboarding, Saved, community moderation, collection management, and route/event/Journey behavior.
Their new evidence is redirected under `artifacts/stage-12/journey-regressions`; historical stage
captures are not overwritten. A separate four-project compatibility run covers browser engines.

## Performance and production-like browser evidence

Method: a local `next build`/`next start` production server with local Supabase and real Mapbox.
Chrome desktop uses 1440×900. The constrained profile uses 390×844, 4× CPU slowdown, 150 ms
latency, 1.6 Mbps down, 750 Kbps up, and disabled cache. Values are single-run lab diagnostics,
not field percentiles.

The first constrained run found map readiness at 12,557 ms. Stage 12 kept the 8-second budget and
introduced an existing-tier downgrade: on narrow screens reporting data-saver, 2G/3G, or under
2 Mbps, Mapbox uses low quality with 3D/terrain disabled while the persistent map, Beacons, list,
selection, and journeys remain. The final profile measured 5,281 ms map readiness, 41.4 ms TTFB,
748,348 transferred JS bytes, an 18,860-byte largest image, LCP 2,932 ms, INP 368 ms, and CLS
0.00072. Map/image/network/CLS budgets passed; local constrained LCP/INP did not meet the field
targets and require deployed p75 plus physical-device acceptance. Desktop measured 2,835 ms map
readiness, 39.9 ms TTFB, 548 ms LCP, 0 CLS, and nine post-ready long tasks; the long-task budget
also remains a performance-owner gate.

Explore keeps exactly one Mapbox instance. Medium quality is the production desktop default:
buildings remain 3D, while costly detailed landmarks/trees/facades are reserved for design review.
Initialization cost and post-ready long tasks are measured separately. Lens, selection, Journey,
route story, Back/Forward, and reduced-motion behavior remain on the persistent adapter boundary.

### Bundle, image, and font audit

- The measured Explore JS transfer is below the 750 KiB ceiling but has little margin; Mapbox GL
  is the dominant dynamic client dependency. React and Mapbox each resolve to one version; no
  server repository or review-route chunk was requested by production Explore.
- Ten original editorial JPEGs range from 244 KB to 1.36 MB, but all UI delivery uses
  `next/image` responsive sizes/lazy behavior; the map fallback now does too. Lab largest response
  was 18,860 bytes. Exact-place alt/credit/license metadata and an intentional field-note fallback
  remain.
- Instrument Serif (70,012 bytes, weight 400) and variable Manrope (165,420 bytes, weights
  200–800) are local, self-hosted through `next/font`, swap safely, and are not duplicated.

## Accessibility and responsive acceptance

Automated/unit/browser review covers semantic main/nav/region structures, skip link, headings,
form labels/errors/live regions, ordered route stops, civil-time labels, semantic discovery list,
Save/moderation state text, visible focus, 44 px primary controls, reduced motion, and no horizontal
overflow at 320, 390, 768, 1024, 1440, or 844×390. Mapbox is never the sole discovery or route
representation. Opening a selected discovery focuses its heading; closing restores the initiating
Beacon/rail/list control, including WebKit where click does not imply focus; hidden world controls
are removed from the tab tree.

Computed-style contrast checks cover muted location metadata (5.19:1), selected-place metadata
(5.59:1), editorial copy (10.48:1), selected Beacon labels (14.59:1), auth error text (5.27:1),
and its explanation (6.49:1). CSS/manual-code review also covers disabled and community states;
the accepted tokens remain unchanged where they pass. Browser zoom, high-contrast mode, and actual
speech output cannot be certified by DOM automation alone.

### Required screen-reader/manual checklist

Run NVDA + Chrome/Firefox and VoiceOver + Safari. For anonymous Explore, sign-in, onboarding,
selected discovery, Save/Saved, collection, route, event, review/correction/report, and moderator
denial: confirm landmark/heading navigation, spoken names/states/errors, focus order/return, live
updates without duplication, ordered stops, link purpose, and complete use without the map canvas.
Also test 200% and 400% zoom, keyboard-only operation, Windows High Contrast, and reduced motion.
Record device/AT/browser/version, result, defects, owner, and date. Status: **NOT PERFORMED — HUMAN
SIGNOFF REQUIRED**.

## Browser and physical-device matrix

| Target | Local evidence | Remaining |
| --- | --- | --- |
| Chrome on Windows | Production routes, map, touch viewport, history, forms, error/degraded states, metrics | Repeat on deployed origin |
| Edge on Windows | Stage 12 compatibility suite | Repeat auth cookies on deployed origin |
| Playwright Firefox on Windows | Stage 12 compatibility suite | Real Firefox desktop spot check |
| Playwright WebKit on Windows | Stage 12 compatibility suite passed after the local HTTP/HTTPS CSP boundary was corrected; this is not Safari certification | Safari/macOS and iPhone Safari |
| Physical iPhone Safari | Not performed | Mandatory manual gate |
| Physical mid-range Android Chrome | Not performed | Mandatory manual gate |

For each physical phone, test map pan/pinch, sheet drag/scroll conflict, touch targets, orientation,
auth confirmation/recovery, Save/Saved, route/event, Back/Forward, slow/offline network transition,
20-minute thermal/memory behavior, and screen reader. Desktop manual checks add keyboard, zoom,
date/time rendering, cookie/session refresh, cross-tab logout, and external links.

## Security, privacy, and analytics

The detailed threat/RLS/function/data inventory is in `SECURITY_RELEASE_REVIEW.md`. All 23 public
tables have RLS. The current database exposes 29 audited security-definer functions, each with an
empty fixed search path and schema-qualified access; execute grants are grouped by anonymous read,
authenticated command, private helper, and auth-trigger need. Stage 12 blocks raw authenticated
settings/preference/interaction writes, bounds command JSON/keys, locks actor workflows, adds
recommendation-event validation/quota/idempotency, and prevents public profile enumeration.

There is no raw taste vector, report text, or precise location in recommendation analytics.
Events contain pseudonymous operation/session IDs, place, lens, rank, version, qualitative match,
and allowlisted reasons. Web Vitals contains only metric/value/rating/navigation type and is off
by default. Product and technical analytics require approved purpose, retention, processor, and
privacy wording before enablement.

V1 account deletion is temporarily operator-run. An owner-only preparation function removes
member-domain rows and nullable staff references; the operator then deletes the Supabase Auth
identity. Immutable safety audit rows may remain only under an approved retention basis. A public
request channel, SLA, privacy notice, and legal review are release gates.

## Headers, tokens, cache, and failure behavior

Production checks validate a Mapbox/Supabase-aware CSP, HSTS, strict referrer policy, restricted
permissions, MIME sniff prevention, and frame denial. `upgrade-insecure-requests` is emitted only
when the configured site URL is HTTPS, preventing the local HTTP browser harness from rewriting
Next assets while retaining the directive on the required deployed HTTPS origin. Private routes are `private, no-store`;
request-local React caches do not cross requests. Recovery proof is HttpOnly/Strict/path-scoped.
The audit found and removed a local service-role JWT from a `NEXT_PUBLIC_` value before the final
build. `pnpm security:scan` now rejects privileged credential shapes and decoded service-role JWTs;
the final scan covered 685 tracked and 59 built-client files with zero findings. Mapbox/Supabase
public credentials remain intentional; hosted origin/scope restriction and unauthorized-origin
denial are not locally proven.

Mapbox error/token/WebGL paths show an editorial fallback and the same semantic ranked index.
Database/public-story outages use generic error UI instead of converting dependency failure to a
404 or resurrecting unpublished fixtures. Save, collection, community, and auth failures retain
user input/state where supported and avoid raw provider messages. Liveness is dependency-free;
readiness returns only `ready`/`unavailable` and 200/503.

## Backup, restore, migration safety, and rollback

The genuine 2026-09-08 local custom backup was 811,616 bytes, SHA-256
`840993CA5B1A7569087CF84802BEF934E96918B105FF8B9AD91DA53F19C188D4`. An isolated restore matched
15 migration rows, 26 places, 26 photos, 92 traits, one collection/route/event, 11 temporary Auth
users, one Saved row, 23/23 RLS-enabled public tables, and PostGIS 3.3.7. Anonymous route,
collection, and event reads succeeded; anonymous profile access was denied. The active database
was not reset; disposable database and dump/list/state files were deleted.

Final regression uses Supabase's migration-built shadow database to replay all immutable
migrations from zero and compare it with the populated local schema, then separately checks the
deterministic seed, generated types, pgTAP, parity, and real sessions. Production migrations are
forward-only: roll back the application when schema remains compatible; use a reviewed corrective
forward migration for database defects. Restore is reserved for destructive corruption with
explicit RPO-loss acceptance. See `OPERATIONS_RUNBOOK.md`.

## Observability, alerting, and cost guardrails

No vendor was added without approval. Structured generic server logs cover health, public story,
auth, recommendation, and mutation failures without private payloads. Opt-in Web Vitals supplies
the minimum client signal. Before launch, configure an approved provider, redaction, retention,
owner/on-call route, synthetic live/ready checks, 5xx/auth/DB/map/mutation/moderation/backup alerts,
and test delivery. Provisional thresholds and escalation live in the runbook.

| Driver | Metered unit / risk | Required guardrail |
| --- | --- | --- |
| Supabase | DB size/compute/egress/Auth/storage | Plan limits, spend/usage alerts, query/connection monitoring, backups/PITR |
| Mapbox | Map loads, tiles/API requests | Exact-origin/minimum-scope token, quota/spend alert, degraded index |
| Vercel | Compute, requests, bandwidth, image optimization | Spend alerts, function/error/latency monitoring, cache review |
| Email | Auth messages | SMTP reputation/quota/bounce alerts and template/redirect test |
| Monitoring | Events/log volume and retention | Allowlist/redaction, sampling where justified, retention/cost cap |

No precise bill is claimed without the selected plans and traffic. Account-level alerts require
human configuration and retained evidence.

## Abuse, dependency, and production configuration

Database quotas/idempotency cover recommendation, onboarding, Save, collection, vote, and
community command abuse/races. They do not replace edge identity/IP limits. Before public launch,
configure conservative provider/platform limits for sign-up/sign-in/recovery, recommendation
events, Save, collection writes, reviews/submissions/reports/votes, and moderation; exclude health
only from expensive dependency checks, monitor denials, and tune from real traffic.

`pnpm audit --prod` reports zero known vulnerabilities. Direct runtime dependencies are Next
16.3.3, React/React DOM 19.2.8, Mapbox GL 3.29.0, Supabase JS 2.112.4, and Supabase SSR 0.12.5.
Node is constrained to >=22 and CI uses 22; local evidence used Node 24.20.0/pnpm 10.34.5. No mass
upgrade is justified for this release.

Production checklist: named Supabase project/region/plan; public keys only in app; redirect/domain
allowlists; SMTP; secure cookie verification; Mapbox token restrictions; HTTPS/DNS; CSP/HSTS;
moderator assignment/revocation; edge limits; backups/PITR/restore owner; monitoring/error provider;
alerts/on-call; spend caps; privacy/terms/retention/deletion channel; content signoff; and deployed
smoke/rollback evidence. Each item needs owner, date, environment, result, and sanitized proof.

## Content QA, freshness, and external links

The launch corpus remains the 26 verified Vilnius records; ten blocked records never reach the
real map. Database invariants prove 26 places/photos and 92 traits. The one editorial collection,
one authored route, and one event are published/approved with immutable slugs. Route estimates are
labelled authored, not navigation. The event is a single `Europe/Vilnius` occurrence, not a
recurrence claim. No UI copy claims “Open now,” “Open tonight,” or a closing time; Tonight means
suitability only.

Link QA found all 26 OSM secondary links responsive. Of 26 primary place sources, 22 returned a
successful response; Pūčkoriai Exposure had a DNS failure, both Lithuanian National Museum links
returned 403 to automation, and Three Crosses returned 429. These are not proof of incorrect
content, but require human-browser recheck. Marathon source/booking responded successfully. All
links are HTTPS and no launch record points to localhost. Wikimedia credit/license pages and exact
photo identity remain part of human content-owner signoff.

Freshness classes: landmark identity/coordinates annually; operating/access/price context
quarterly; source and media-rights links quarterly; events weekly within 60 days, daily within 7
days, and immediately on cancellation/postponement. Stale dynamic claims must be hidden or labelled
for re-verification. The marathon ends `2026-09-13T15:00:00Z` and UI status derives from the
instant/time zone, so it becomes past while historical evidence remains.

### Launch-content signoff — REQUIRES HUMAN SIGNOFF

For every row, the content owner must verify identity, coordinates, copy, category/traits,
publication/moderation, primary/secondary source, photo exactness/alt/credit/license, operating
facts, link exceptions, and verification date; then replace Pending with owner/date/result.

| Record | Last repository verification | Owner signoff |
| --- | --- | --- |
| vno-001 Open Gallery | 2026-08-31 | Pending |
| vno-002 MO Museum | 2026-08-31 | Pending |
| vno-003 Energy and Technology Museum | 2026-08-31 | Pending |
| vno-004 Lukiškės Prison 2.0 | 2026-08-31 | Pending |
| vno-005 National Gallery of Art | 2026-08-31 | Pending |
| vno-006 Contemporary Art Centre | 2026-08-31 | Pending |
| vno-007 Railway Museum | 2026-08-31 | Pending |
| vno-008 Literatų Street | 2026-08-31 | Pending |
| vno-009 SODAS 2123 | 2026-08-31 | Pending |
| vno-010 Užupis Art Incubator | 2026-08-31 | Pending |
| vno-011 Bernardine Garden | 2026-08-31 | Pending |
| vno-013 Vingis Park | 2026-08-31 | Pending |
| vno-014 Belmontas | 2026-08-31 | Pending |
| vno-015 Pūčkoriai Exposure | 2026-08-31 | Pending/link recheck |
| vno-016 Three Crosses Hill | 2026-08-31 | Pending/link recheck |
| vno-017 Subačius Viewpoint | 2026-08-31 | Pending |
| vno-020 Markučiai Manor | 2026-08-31 | Pending |
| vno-021 Halės Market | 2026-08-31 | Pending |
| vno-023 Senatorių Passage | 2026-08-31 | Pending |
| vno-024 Vilnius TV Tower | 2026-08-31 | Pending |
| vno-025 Vilnius University Botanical Garden, Kairėnai | 2026-08-31 | Pending |
| vno-027 Verkiai Manor Park | 2026-08-31 | Pending |
| vno-029 Tuskulėnai Peace Park | 2026-08-31 | Pending |
| vno-030 Rasos Cemetery | 2026-08-31 | Pending |
| vno-031 Bastion of the Vilnius Defence Wall | 2026-08-31 | Pending/link recheck |
| vno-033 House of Histories | 2026-08-31 | Pending/link recheck |
| Collection: Four versions of Vilnius | 2026-09-06 | Pending |
| Route: Four versions of Vilnius | 2026-09-06 | Pending |
| Event: Swedbank Vilnius Marathon 2026 | 2026-09-06 | Pending/time-sensitive |

## Final release classification

Final local recommendation: **READY AFTER MANUAL GATES**. The authoritative regression is green;
engineering completion cannot approve the public release. Exact remaining public gates are:
deployed domain/HTTPS/auth/email evidence; Mapbox token origin/scopes; hosted backup/PITR and
first restore; monitoring/alerts/on-call; edge abuse limits; privacy/legal/retention/deletion
process; named moderator/content/operations owners; all content rows signed; NVDA/VoiceOver and
keyboard/zoom checks; physical iPhone Safari and Android Chrome; deployed field-performance
acceptance; and one successful protected-branch CI/deployment/rollback rehearsal.
