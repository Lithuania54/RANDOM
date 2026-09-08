# Security Release Review

Status: Stage 12 local review, 2026-09-08. This document records engineering evidence,
not a penetration-test certificate or legal approval.

## Trust boundaries

The browser receives only the Mapbox public token and Supabase publishable key. Supabase
Auth owns credentials and cookie-backed sessions; PostgreSQL RLS and narrow RPCs remain the
authorization boundary. `service_role`, database-owner access, moderator assignment, hosted
backups, and account deletion are operational boundaries and must never enter browser code.
Mapbox, Supabase, Vercel, email delivery, Wikimedia-hosted source pages, and linked place/event
sites are external dependencies.

## Auth, cache, and cross-site mutation

Server code resolves identity from the Supabase session, never a submitted user ID. Protected
routes redirect anonymous users and emit `Cache-Control: private, no-store`; public story reads
use request-local React caching only. Safe-return paths accept internal absolute paths and reject
external origins. Password recovery now requires both a successful PKCE code exchange and a
short-lived, `HttpOnly`, `SameSite=Strict`, production-`Secure`, path-scoped proof cookie before
password update.

Next Server Actions provide the same-origin `Origin`/`Host` check, while Supabase browser calls
use a bearer session unavailable to another origin. The recommendation-event endpoint is a
same-site, JSON-only, low-impact telemetry mutation; the session cookie is `SameSite=Lax`, the
body is capped at 1 KiB by the reporter/4 KiB by the route, and database quotas apply. Hosted
edge/IP controls remain mandatory because database quotas do not stop connection or bandwidth
abuse.

## RLS and raw-table access

All 23 public tables have RLS enabled. pgTAP exercises anonymous, owner, other-user,
moderator, and service/admin boundaries.

| Data | Ordinary read | Ordinary write |
| --- | --- | --- |
| Published places, sources, traits, photos, events | Anonymous/member under publication policies | Admin/editorial path only |
| Profiles, settings, preferences, onboarding, interactions, Saved | Owner only; profiles are no longer enumerable | Bounded RPC only; raw protected-workflow DML denied |
| Collections/routes and ordered children | Public published/active or owning member | Owner command RPC with revision, membership, size, and idempotency checks |
| Reviews/submissions/votes/reports | State- and actor-filtered RPC/policies | Authenticated command RPC; moderator transitions require private role membership |
| `private` / `ingest` schemas | No anonymous/member table access | Owner/service operations only where explicitly granted |

Stage 12 revoked inherited authenticated writes to settings, preferences, and interactions,
revoked anonymous profile reads, and added explicit raw-DML denial tests. Private/unpublished
story records return the same absence response as nonexistent records.

## Privileged-function audit

The live schema contains 29 `SECURITY DEFINER` functions. Every one has `search_path=''`, uses
schema-qualified relations, and contains no dynamic SQL. They are grouped as follows:

- Five anonymous-capable reads: viewport/nearby discovery, public community context,
  collection read, and route read. RLS/publication predicates constrain results.
- Nine authenticated public boundaries: onboarding save/state/reset, Saved, recommendation
  events, collection/route/community commands, and moderator membership. Each derives
  `auth.uid()`; workflow writes validate state/revision and operation identity.
- Fourteen private helpers/original command implementations plus the auth-profile trigger.
  Ordinary roles cannot execute them; limited `service_role` grants retained by the original
  onboarding/story functions are deliberate administrative capability.
- The profile-sync trigger accepts only `auth.users` trigger input. Moderator checks read the
  private assignment table; clients cannot self-assign.

`private.prepare_account_deletion(uuid)` is deliberately **not** security-definer and has no
anonymous, authenticated, or service-role execute grant. Only a database-owner/operator path
may run it.

## External input and rendering

React text rendering is used throughout; there is no `dangerouslySetInnerHTML`, HTML/Markdown
renderer, or user-controlled style injection. SQL constraints and command parsers cap text,
JSON, coordinates, arrays, state names, and command keys. External community URLs must be
public HTTPS URLs; links use `rel="noreferrer nofollow"`. Source and booking contracts reject
non-HTTPS URLs. No server code fetches submitted evidence URLs, preserving the no-scraping and
no-SSRF boundary. Recommendation and opt-in Web Vitals routes enforce actual encoded body limits
even when `Content-Length` is absent and reject unknown fields. Representative HTML/script
payloads remain inert text in integration tests.

## Secrets, tokens, and headers

The production regression found a local service-role JWT incorrectly assigned to a
`NEXT_PUBLIC_` key in ignored `.env.local`; this explained RLS-bypassing test behavior and was
replaced with the current local publishable key before rebuilding. `pnpm security:scan` now checks
tracked files and built client chunks for privileged credential shapes and decoded service-role
JWT claims without printing values. Its final run covered 685 tracked and 59 built-client files
with zero findings. Dumps, local backup SQL, and test traces remain ignored. `pnpm audit --prod`
reported no known vulnerability. Database type/parity verification invokes the installed Supabase
CLI directly through Node; no fixed arguments are concatenated through a Windows shell.

The tested production policy sets CSP for the actual self/Mapbox/Supabase/blob-worker needs,
`Referrer-Policy: strict-origin-when-cross-origin`, a restricted `Permissions-Policy`,
`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `frame-ancestors 'none'`, and HSTS
under production HTTPS. `upgrade-insecure-requests` is emitted only when
`NEXT_PUBLIC_SITE_URL` explicitly uses HTTPS; this preserved the required deployed control while
preventing WebKit from rewriting an intentionally HTTP local verification origin. CSP keeps
`unsafe-inline` for current Next/style compatibility;
eliminating it would require a nonce-based rendering change and is a documented defense-in-depth
follow-up, not grounds to weaken the working policy.

Before public deploy, create a Mapbox public token restricted to the exact HTTPS origins with
only Mapbox GL public read scopes, verify denial from an unlisted origin, and document rotation.
The Supabase publishable key is intentionally public; never expose `service_role`.

## Privacy inventory and deletion

| Category | Purpose / visibility | Sensitivity and deletion implication |
| --- | --- | --- |
| Auth identity and profile | Sign-in and display; identity is owner-only | Email/account identifiers; delete through Auth Admin after domain cleanup |
| Taste/onboarding | Deterministic ranking; owner-only | Preference inference; delete with profile cascade |
| Recommendation interactions | Reproducibility and product quality; owner/admin | Pseudonymous session, rank/lens/reasons; no raw taste vector or precise location |
| Saved/private stories | User utility; owner-only unless explicitly public | Delete on account removal; editorial stories remain |
| Reviews/submissions/votes/reports | Community and safety workflows | Authorship/report content can be sensitive; delete authored rows, retain only justified pseudonymous audit history |
| Moderator/audit records | Authorization and abuse investigation | Restricted; retention requires policy/legal approval |

Browser geolocation is used transiently to reframe/rank and is not stored. Recommendation events
store only a fixed Vilnius city anchor, not submitted coordinates. Technical Web Vitals contain
metric name/value/rating/navigation type only and are off unless explicitly enabled.

V1 uses a documented manual deletion workflow: verify requester/UUID, export the affected-row
summary, run the owner-only preparation transaction, remove the Auth identity through Supabase
Admin, verify absence, and record any retained audit basis. Legal review must set final retention,
privacy-notice wording, processor disclosures, and response SLA before launch.

## Remaining deployment controls

- Verify production redirects, secure cookies, SMTP, session refresh, logout, and account
  enumeration behavior over the real domain.
- Configure edge/IP rate limits for auth and mutation routes, provider spend/usage alerts,
  moderator provisioning, and protected backup/PITR retention.
- Select and configure an approved error/alert provider with redaction and an on-call owner.
- Complete NVDA/VoiceOver, physical mobile, content-owner, privacy/legal, and token-origin gates.
