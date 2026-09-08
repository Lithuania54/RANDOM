# Operations Runbook

Status: Stage 12 local procedure, 2026-09-08. Hosted-provider actions are explicitly marked.

## Deploy and verify

1. Require green CI and the final Stage 12 regression on the release commit.
2. Apply Supabase migrations forward in a staging project, run pgTAP/integration smoke checks,
   inspect migration locks/duration, then apply the same immutable files to production.
3. Deploy the application with the approved public environment values. Never copy local keys.
4. Check `GET /api/health/live` returns `200 {"status":"live"}` and
   `GET /api/health/ready` returns `200 {"status":"ready"}` without dependency detail.
5. Verify `/explore`, one discovery, collection, route, and event; verify an invalid/private
   record is 404; verify `/design-review/*` is 404.
6. Recheck CSP/HSTS on HTTPS, auth confirmation/recovery, Save, moderation denial, Mapbox token
   origin restriction, Web Vitals, logs, and alert delivery.

Production environment checklist: `NEXT_PUBLIC_SITE_URL`, Supabase URL and publishable key,
Mapbox public token, approved auth redirects, SMTP/templates, HTTPS/custom domain, secure cookies,
moderator assignments, backup/PITR, rate limits, monitoring, alert recipients, and spend caps.
Technical Web Vitals may be enabled with `NEXT_PUBLIC_ENABLE_TECHNICAL_TELEMETRY=true` only after
the privacy notice and log retention are approved.

## Health, monitoring, and alerts

Liveness proves the Next process answers; readiness performs one narrow public Supabase read.
Neither proves email, Mapbox, backups, or all mutations. Monitor server 5xx, readiness failures,
auth failures/rate limits, database/RPC errors, recommendation fallback, Mapbox load failures,
mutation/moderation failures, backup jobs, latency/Web Vitals, and provider usage.

Initial provisional alerts require tuning after traffic exists: page immediately on readiness
failure for 5 minutes, 5xx above 2% over 10 minutes with at least 20 requests, or a failed backup;
ticket sustained p75 LCP above 2.5 s, INP above 200 ms, CLS above 0.10, mutation failure above
5%, Mapbox failure above 5%, or moderation queue oldest age above 24 hours. Low-volume absolute
failures must still be visible. Logs must omit passwords, tokens, raw taste vectors, report body,
precise location, and full provider errors.

## Local backup and isolated restore

The 2026-09-08 drill used an ACL-preserving custom dump of the full local database. It produced
811,616 bytes with SHA-256
`840993CA5B1A7569087CF84802BEF934E96918B105FF8B9AD91DA53F19C188D4`. The dump was kept only in
the OS temporary directory, restored to a uniquely named disposable database, and then removed.
It contains auth/user data and possibly encrypted Vault material: treat every dump as a secret.

Local backup core command (use a unique name and access-controlled temporary directory):

```powershell
docker exec supabase_db_vilnius-discovery pg_dump -U postgres -d postgres `
  --format=custom --no-owner --file=/tmp/stage12-<id>.dump
docker cp supabase_db_vilnius-discovery:/tmp/stage12-<id>.dump <secure-temp-path>
Get-FileHash -Algorithm SHA256 -LiteralPath <secure-temp-path>
```

For the local Supabase image, create the restore TOC with `pg_restore -l` and omit extension-owned
`TABLE DATA extensions spatial_ref_sys`, protected `TABLE DATA vault secrets`, system-schema ACL
entries, and `DEFAULT ACL` entries. Keep application ACL entries for `public`, `private`, and
`ingest`. Restore only to an exact, verified name matching `stage12_restore_<12 hex>`:

```powershell
docker exec supabase_db_vilnius-discovery createdb -U postgres -T template0 stage12_restore_<id>
docker exec supabase_db_vilnius-discovery pg_restore -U postgres `
  -d stage12_restore_<id> --no-owner --use-list=/tmp/stage12-<id>.list `
  --exit-on-error /tmp/stage12-<id>.dump
```

The successful drill matched active/restored counts: 15 migrations, 26 places, 26 photos, 92
traits, 1 collection, 1 route, 1 event, 11 temporary local Auth users, and 1 Saved row. All 23
public tables had RLS, PostGIS 3.3.7 loaded, anonymous story reads succeeded, and anonymous profile
enumeration remained denied. The active `postgres` database retained 26 places throughout.

Before deleting anything, query `pg_database` and resolve the absolute temp path. Drop only the
verified disposable database, remove exact container files, then remove the exact local temp
directory. Never reset the active database for a restore drill.

## Hosted disaster recovery

Production must use Supabase-managed encrypted backups/PITR appropriate to the selected plan,
with a provisional RPO of 24 hours (target 1 hour when PITR is enabled) and RTO of 4 hours.
The named operations owner performs quarterly isolated restores and verifies migrations, PostGIS,
RLS, content/user counts, public RPCs, and authentication. Backup failure pages the owner. Recovery
also covers Supabase keys, Mapbox token, Vercel environment values, SMTP credentials, DNS, and any
future external assets. The local drill is not hosted backup certification.

## Rollback and incident response

- **Application failure:** stop promotion, roll back to the last known-good application artifact,
  retain the forward-compatible database, run health/journey smoke checks.
- **Migration failure:** stop writes/deploy; do not reverse blindly. Restore only if destructive
  corruption occurred and RPO loss is accepted; otherwise ship a reviewed corrective forward
  migration. Capture the failed statement and locks without recording row contents.
- **Bad content:** unpublish/moderate the affected record or apply a reviewed seed/content
  correction; retain provenance history.
- **Broken ranking/config:** disable the changed environment/config or restore the known ranking
  version; preserve deterministic reasons and event compatibility.
- **Auth incident:** disable affected flow if needed, rotate exposed credentials, revoke sessions,
  verify redirects/cookies, and communicate user impact.

For any incident: acknowledge, assign incident commander, preserve timestamps/sanitized evidence,
contain, recover, verify critical journeys, notify required parties, and write a follow-up. A
Mapbox outage should leave the semantic index usable; a Supabase outage should produce the generic
error boundary/readiness 503 rather than stale private data.

## Token rotation and moderator access

Mapbox: create a replacement public token with minimum read scopes and exact HTTPS origins, deploy,
verify map plus denial from an unlisted origin, then revoke the old token. Supabase: rotate only
through the provider workflow, update server/platform secrets, deploy, verify auth and RLS, then
revoke old material. Never paste values into tickets or Git.

Moderator provisioning/revocation is a database-owner operation against
`private.moderator_accounts`; verify the exact Auth UUID and least-privilege role, record approver
and timestamp, then test ordinary-user denial. Revocation must be immediate and followed by session
refresh/revocation if the incident warrants it.

## Content correction and event expiry

Unpublish unsafe or materially wrong content first, then correct source, coordinates, copy, media,
and verification timestamp through the reviewed editorial path. Do not rewrite historical audit
evidence. Landmark identity is reviewed annually; operating/access facts quarterly; source/media
links quarterly; events weekly within 60 days and daily within 7 days.

The marathon instance ends at `2026-09-13T15:00:00Z`. Rendering derives upcoming/live/past from
`Europe/Vilnius` instants, so it becomes past without deleting history. An owner must check
postponement/cancellation before launch and immediately update `event_state` when the source
changes. Unsupported opening-hours claims such as “Open now” must not be published.

## Manual account deletion

1. Verify the requester and exact Auth UUID out of band; place the request under restricted access.
2. In a database-owner transaction, call
   `private.prepare_account_deletion('<verified-uuid>'::uuid)` and record only returned counts.
3. Review the count summary, commit, then delete the same identity through the Supabase Auth Admin
   UI/API. Do not expose an admin credential to the app.
4. Verify profile/preferences/onboarding/interactions/Saved/member stories/community authorship are
   absent. Verify nullable staff references were cleared and document any pseudonymous audit rows
   retained under the approved schedule.
5. Close the request with completion time and operator; escalate any legal hold before deletion.
