# Authentication

## Implemented architecture

Stage 6 uses Supabase email/password Auth through pinned `@supabase/supabase-js@2.112.4` and `@supabase/ssr@0.12.5`. The repository now requires Node.js 22 or newer; validation used Node.js 24.20.0. Explore remains anonymous and fixture-default.

`src/lib/supabase/client.ts` creates browser clients only for browser auth events and sign-out. `server.ts` creates a fresh cookie-aware client per request. It never trusts `getSession()` for authorization: server surfaces use `getClaims()` and then query under the caller's RLS identity. No application module reads a service-role or secret key.

Next.js 16 uses `src/proxy.ts`, not legacy middleware. Its narrow matcher refreshes auth cookies for Explore and auth/account routes, copies updates to both request and response, and marks responses `private, no-store`. Account, contribution, reset, and auth routes are explicitly dynamic with no revalidation.

## Environment and local setup

Copy the browser-safe names from `.env.example`:

```text
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

Stage 5 server aliases remain available for the server-only discovery repository. Do not put a secret/service key in a `NEXT_PUBLIC_*` variable.

Run `pnpm db:start`, then `pnpm db:reset`. Local confirmation mail is enabled and captured by Mailpit at `http://127.0.0.1:54324`; it is not delivered publicly. Open the newest confirmation or recovery message there. Required local redirects are:

- `http://localhost:3000/auth/callback`
- `http://localhost:3000/auth/recovery`
- the equivalent `http://127.0.0.1:3000/...` URLs

Production must configure an exact `NEXT_PUBLIC_SITE_URL`, matching Supabase redirect allow-list entries, an SMTP provider, and reviewed email templates before release.

## Product flows

- `/sign-up` validates display name, email, and the configured 8-character letter-plus-digit password policy. It returns a confirmation-required state without disclosing whether an account already exists.
- `/auth/callback` exchanges the PKCE code and returns to `/explore`; invalid, reused, or expired links go to a non-sensitive `/auth/error` state.
- `/sign-in` accepts only validated internal `returnTo` paths. External, protocol-relative, malformed, oversized, backslash, and recursive auth destinations fall back to `/explore`.
- `/forgot-password` always presents account-neutral copy. `/auth/recovery` exchanges the emailed code before `/reset-password` permits an update.
- `/account` and `/contribute` authorize on the server. `/contribute` is an intentional Stage 6 proof, not a Stage 10 submission UI.
- Browser auth events refresh Server Components across tabs; a privileged page still revalidates identity and RLS on its next request.

## Profile and RLS invariant

Migration `20260901000700_auth_profile_sync.sql` installs a reviewed `security definer` trigger with an empty `search_path`. Every inserted `auth.users` row receives exactly one `profiles` and one `profile_settings` row. Retries use conflict-safe inserts, protected fields retain database defaults, and onboarding starts as `not_started`. Browser metadata supplies only the bounded display name.

Real Supabase sessions prove that User A reads/updates own settings, User B sees no User A settings and cannot create User A preferences, anonymous clients cannot query private settings, and published discovery RPCs remain public. Ordinary product requests always use the publishable key plus the caller's session; the local secret key exists only inside test-process administration.

## Verification and failure states

Run:

```powershell
pnpm test
pnpm db:test
pnpm test:auth:integration
pnpm test:e2e:auth
pnpm test:e2e
```

The test harness creates `.invalid` local users with per-run random passwords and deletes them afterward. It never prints passwords, cookies, codes, or keys; Playwright tracing/video are disabled for auth flows. Sanitized Mailpit evidence and screenshots live in `artifacts/stage-6/authentication/`.

User copy covers invalid credentials, weak input, duplicate signup, rate limiting, provider outage, invalid/expired callbacks, and reused links without exposing provider/database messages. Development diagnostics log only context, code, name, and status.

## Known limits and Stage 7 handoff

Stage 6 intentionally omits OAuth, MFA, production SMTP/template validation, a full profile editor, saves, reviews, submissions, and taste calibration. Before production, configure hosted environment values/redirects, test real email delivery, review cookie/domain behavior behind HTTPS, and apply deployed rate-limit/abuse controls. Stage 7 may build comparative taste onboarding on `profile_settings.onboarding_state` and `user_preferences`; it must reuse this server identity/RLS boundary and must not change authentication semantics opportunistically.

## Stage 9 follow-up — safe Save return

The preceding Stage 6 evidence is historical. Save now preserves a validated internal
destination through both sign-in and sign-up. Confirmation consumes a callback-scoped,
30-minute HttpOnly/SameSite=Lax `discovery-auth-return` cookie (Secure in production).
Only a safe path is stored, never a mutation or credentials. In the original browser,
confirmation returns to the discovery with a clear Save prompt; another browser falls
back to Explore. Authentication never automatically saves a place. Recovery semantics
are unchanged. Private saved routes reuse existing server authorization and RLS.

The local stack now uses `553xx` ports; Mailpit is `http://127.0.0.1:55324`.
This avoids a Windows-reserved TCP range without resetting the existing database.
See `SAVED_PLACES.md` for current validation and `SUPABASE_FOUNDATION.md` for recovery.

## Stage 9 adversarial review — 2026-09-05

The original owner-profile UPDATE grant also covered `contributor_status`. Save does
not use that field for authority, but members could promote or unsuspend themselves.
Migration `20260905001000_profile_update_privileges.sql` revokes client INSERT and
table-wide UPDATE; authenticated owners retain only `display_name` and `avatar_path`
updates through existing RLS. The auth trigger still creates profiles atomically.
Six new pgTAP assertions and real-session auth tests prove permitted rename, denied
status changes/inserts and cross-owner isolation. No moderator system is introduced.

## Stage 12 release hardening — 2026-09-08

Recovery no longer treats any authenticated session as password-reset authority. A successful
PKCE recovery exchange sets a short-lived random `HttpOnly`, `SameSite=Strict`, production-`Secure`,
`/reset-password` proof cookie; the update action requires it, deletes the exact path-scoped cookie,
and redirects the authenticated session to a non-sensitive success state. Reset pages are
noindex and protected/auth/account routes are private/no-store. Safe internal return paths and
server-derived identity remain mandatory.

Public profile enumeration is removed. Manual account deletion is two phase: database-owner domain
cleanup, then Auth Admin identity deletion, with retained audit reviewed under policy. Production
domain redirects, SMTP, secure cookies, cross-tab/session refresh, provider rate limits, and account
enumeration remain deployed manual gates.
