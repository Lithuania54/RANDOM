# Data Model

## Modeling principles

- PostgreSQL is the source of truth; TypeScript types are generated or derived from schemas, not independently invented.
- Canonical places are separate from external source records and community submissions.
- Coordinates use PostGIS types and spatial indexes, not unrelated latitude/longitude columns.
- Traits are normalized, bounded, explainable values; tags are descriptive labels, not ranking vectors.
- Community content has explicit author, moderation, provenance, and lifecycle state.
- User interaction names and payloads are versioned from the first release.
- Migrations are forward-only, reviewed SQL stored under `supabase/migrations/`.

Use UUID primary keys, `timestamptz` for instants, UTC storage, explicit local time zones for schedules, `created_at`/`updated_at`, and constrained status values. Prefer soft archival/status transitions for moderated content; do not add generic soft-delete columns to every table.

## Domain relationships

```text
auth.users ── profiles ── user_preferences ── trait_definitions
     │              └──── user_place_interactions ──── places
     │                                                    ├─ place_traits
     ├─ reviews ── review_traits                          ├─ place_tags
     ├─ collections ── collection_places                 ├─ place_sources
     ├─ routes ── route_points                           ├─ place_photos
     └─ submissions ── submission_votes                  ├─ events
                              └──────── reports ──────────┘
```

## Core entities

### Identity and taste

| Table | Essential fields and rules |
| --- | --- |
| `profiles` | `id` references `auth.users`; display name, avatar path, home locale, onboarding state, contributor status. Public profile fields must be separable from private settings. |
| `trait_definitions` | Stable key such as `quiet` or `local_authenticity`, label, description, polarity, active/version fields. Product-managed. |
| `user_preferences` | `(user_id, trait_id)` unique; `value numeric` constrained to `[-1,1]`, confidence `[0,1]`, source (`onboarding`, `behavior`, `manual`), updated timestamp. Keep explicit preferences distinguishable from inferred values. |

### Places and provenance

| Table | Essential fields and rules |
| --- | --- |
| `places` | UUID, slug, canonical name, editorial summary, `location geography(Point,4326)`, category, neighborhood, price band, time zone, status, provenance class (`curated`, `community`, `sourced`, `hybrid`), moderation state. GiST index on `location`; partial indexes for published/current rows. |
| `place_traits` | `(place_id, trait_id)` unique; value `[0,1]`, confidence `[0,1]`, origin and model/rule version. Curated overrides remain traceable. |
| `place_tags` | Controlled or editorial tag plus origin; for display/search, not a substitute for traits. |
| `place_sources` | Provider, source record ID, source URL, license/attribution, source release, raw confidence, imported/observed time, operating state, normalized payload hash. Unique by provider and source ID. |
| `place_source_links` | Optional many-to-one link/history between source records and a canonical place, including match method, confidence, and reviewer. Supports merges/splits without replacing canonical IDs. |
| `place_photos` | Storage path or licensed remote URL, rights owner/source/license, alt text, dimensions, focal point, sort order, moderation state. |
| `opening_periods` | Place, day or effective date range, local open/close time, exceptional closure marker, source and observed time. Treat “open now” as derived, never a stale boolean. |

`operating_status` means active/temporarily closed/permanently closed; it is distinct from current opening hours. Coordinates are supplied to PostGIS in longitude/latitude order and SRID 4326.

### Time, routes, and collections

| Table | Essential fields and rules |
| --- | --- |
| `events` | Host/place, title, summary, `starts_at`, `ends_at`, venue location override, timezone, price, booking URL, source, source event ID, moderation/status. Index time range and spatial point. |
| `collections` | Owner, title, slug, description, cover treatment, visibility, collaboration mode (deferred), status. |
| `collection_places` | Collection/place unique pair, position, contributor, note, added time. Stable ordered positions; avoid storing a place ID array. |
| `routes` | Owner/curator, title, summary, mode, expected duration/distance, optional `path geometry(LineString,4326)`, visibility/status. Path is editorial in V1, not an optimized navigation result. |
| `route_points` | Route, ordered position, optional place, `location geography(Point,4326)`, stop note, dwell minutes. |

### Reviews, behavior, and moderation

| Table | Essential fields and rules |
| --- | --- |
| `reviews` | Author/place, overall value, body, visit context/date (coarse), moderation state, timestamps. One active review per user/place for V1. |
| `review_traits` | Review plus structured dimension key/value and optional applicability context. Validate allowed dimensions by place category. |
| `user_place_interactions` | Append-only ID, user, place, canonical event name, occurred time, session ID, lens, coarse context, rank/version, privacy-safe metadata JSON. Deduplicate with an optional idempotency key. |
| `submissions` | Author, submission type, proposed canonical fields/geometry, target place when correcting, evidence, workflow state, assigned moderator, resolution. Do not write community proposals directly into published places. |
| `submission_votes` | Submission/user unique pair, vote type, reason, timestamp. A vote is evidence, not automatic publication authority. |
| `reports` | Reporter, target type/ID, reason, details, state, resolution metadata. Restrict reporter/moderator visibility. |

Canonical interaction names begin with:

```text
discovery_impression, discovery_opened, discovery_saved,
discovery_unsaved, discovery_liked, discovery_disliked,
discovery_dismissed, discovery_visited, review_submitted,
discovery_shared, route_started, route_completed
```

Names describe completed domain events, not UI controls such as `button_clicked`.

## Spatial access patterns

Expose narrowly scoped database functions rather than arbitrary client queries:

- `discoveries_in_view(bounds, lens, context, limit)` for viewport candidates;
- `discoveries_near(point, radius_m, context, limit)` using `ST_DWithin`;
- nearest-neighbor ordering using the indexed geography distance operator;
- route candidates intersecting a viewport or corridor;
- events filtered by a `tstzrange` overlap and spatial radius.

Every common spatial query needs `EXPLAIN (ANALYZE, BUFFERS)` evidence before launch. Add bounding, status, and maximum-limit guards to RPCs. Return a compact map DTO rather than full place/review records.

## Recommendation-facing views

Create versioned, read-focused views/functions that yield one candidate row with:

- place identity and compact display fields;
- point geometry serialized for the client;
- current operational/event context;
- normalized trait vector and confidence;
- quality/community aggregates with sample counts;
- user interaction summaries;
- provenance/moderation flags.

Do not persist one timeless `match_score` on `places`. Scores depend on user, lens, time, location, and ranking version. Log the displayed score/version with the impression for reproducibility.

## RLS and authorization matrix

| Data | Anonymous | Authenticated owner/user | Moderator/service |
| --- | --- | --- | --- |
| Published places/events/curated routes | Read | Read | Manage through trusted workflow |
| Profiles | Public projection only | Read/update own private fields | Restricted support access |
| Preferences/interactions/saves | None | Own rows only | Aggregated or audited access only |
| Collections | Read public | CRUD own; follow visible | Moderate reported content |
| Submissions/reviews | Read published projection | Create/read own; limited edit while pending | Review and resolve |
| Source/import tables | No client access | No client access | Service/admin only |
| Reports | None | Create/read own status | Review and resolve |

Enable RLS on every exposed relation and pair policies with explicit grants. Security-definer functions require a fixed empty `search_path`, schema-qualified objects, least-privilege execution grants, and tests for anonymous, owner, other-user, and moderator roles.

## Seed and import strategy

The first dataset is a reviewed, version-controlled Vilnius seed file, not a production scrape. Keep stable seed IDs and validation for required editorial, spatial, trait, rights, and provenance fields.

Overture Places is a candidate source, not a canonical truth set: its own documentation notes duplicates, junk, and incomplete properties. Import a geographic/category subset to a staging schema, preserve GERS/source identifiers and release version, filter confidence, then curate matches into canonical places. The Overture category schema is changing; adapters must map provider taxonomy to internal stable categories rather than leaking it into product logic.

Use OSM-derived data for appropriate geography/trails with attribution and an explicit license review. Do not build production traffic on public OSM tile or Nominatim endpoints; use Mapbox or a contracted/self-hosted service. Never erase source attribution during merges.

## Stage 5 implementation evidence

The local Supabase implementation now realizes this model across intentionally exposed `public`, server-only `private`, audit-only `ingest`, and `extensions` schemas. The reviewed migrations create all named foundation tables plus a separate `profile_settings` relation so public profile fields do not expose locale/onboarding state. Canonical places, private provider records, audited candidates, and community proposals have independent identities and lifecycle constraints.

Twenty-six audited Vilnius records seed as approved published canonical places; eight `needs_review` and two `unverified` records remain non-exposed import candidates. PostGIS geography, GiST indexes, bounded `discoveries_near` / `discoveries_in_view` functions, generated TypeScript types, explicit grants/RLS, pgTAP role tests, reset/idempotence, and fixture/database parity are evidenced in `SUPABASE_FOUNDATION.md`.

The implementation does not resolve the deferred opening-hour exception library or category-specific review dimension catalogue. Their tables enforce safe structural bounds without claiming final semantics.

## Stage 6 identity evidence

`auth.users` insertion now invokes `private.ensure_auth_profile` through an `after insert` trigger. The security-definer functions use an empty `search_path`, schema-qualified relations, and no client execution grant. An idempotent retry cannot replace `display_name`, `contributor_status`, or `onboarding_state`; protected values continue to come from database defaults. Existing auth users are backfilled by the same helper.

The public projection remains `profiles`; `profile_settings` remains owner-only. Real authenticated Data API sessions prove own-setting access, cross-user invisibility/write denial, and anonymous denial without changing Stage 5 grants or policies. Signup initializes `profile_settings.onboarding_state = 'not_started'`, leaving Stage 7 to create preferences explicitly.

## Stage 7 taste-onboarding evidence

Migration `20260901000800_taste_onboarding.sql` extends `profile_settings` with the active definition version, next question, monotonic revision, completion time, and a `skipped` state. `onboarding_answers` is the current source of truth: one owner/version/question row holds the latest validated answer. `onboarding_events` is private append-only operation history containing prior/current answers, revision, timestamp, and a unique idempotency key.

Authenticated users can select only their own answer and event rows. They receive no direct write grant. The schema-qualified, empty-`search_path` functions `save_onboarding_answer`, `set_onboarding_state`, and `reset_onboarding` authenticate with `auth.uid()`, reject stale revisions, and perform each transition atomically. A save recomputes and replaces only `user_preferences.source = 'onboarding'`; reset removes current onboarding answers and that derived projection while retaining operation history and future manual or behavioral evidence.

## Stage 8 recommendation evidence

No Stage 8 migration is required. The existing `discoveries_near` RPC is the bounded spatial candidate boundary; the rank service joins its canonical IDs to RLS-visible `places`, `place_traits`, and `trait_definitions` for versioned domain features. Stored place-trait confidence remains null for the binary seed import. `vilnius-rank-v1` applies a documented conservative curated/source-rule confidence prior in code without rewriting database evidence.

The existing `user_place_interactions` contract already supports `discovery_impression`, `discovery_opened`, and `discovery_dismissed`, plus rank position/version, Lens, coarse context, privacy-safe metadata, session ID, and owner-scoped idempotency. Stage 8 uses that table directly. Impressions and opens do not become Stage 9 saves; a detail close is not a dismissal. Normal writes use the authenticated caller and remain owner-only under the existing grants/RLS.

Rank configuration stays in typed version-controlled code rather than a runtime table. This keeps `vilnius-rank-v1` reproducible from Git and avoids an untracked administrative configuration path. Result diagnostics are transient server-domain values, not database columns. Only canonical events needed for evaluation persist.

## Deferred decisions

- Opening-hours representation library and exception semantics.
- Multilingual editorial content model for Lithuanian/English.
- Review dimension catalogue per category.
- Canonical merge/split moderator interface.
- Storage of raw imported payloads versus object-storage snapshots.
- Retention window and consent model for precise interaction context.

Resolve these before their implementation milestone, not during the initial visual prototype.

## Stage 9 addition — private current saves

`saved_places(user_id, place_id, saved_at)` uses a composite primary key, owner-only read
RLS, and an owner/time index. Only `set_saved_place(text, boolean, uuid)` may mutate it
through ordinary authenticated access. That function derives the owner, serializes their
operations, checks canonical visibility for saves, and atomically emits exactly one
`discovery_saved`/`discovery_unsaved` event per state transition. No-op operations emit
none. Direct interaction inserts cannot impersonate those two events.

`private.saved_place_operations` stores owner/operation ID, stable discovery key, desired
state and timestamp. It records no-ops too, prevents replaying an old save after a newer
unsave, and rejects ID/payload collisions. Browser clients cannot read or write the ledger.
Saves/operations cascade with owner deletion; place deletion removes active saved rows.
Public saved-list joins omit hidden/closed canonical content; an owner may still remove
a hidden save without learning restricted place fields. Collections remain unchanged.

Media approval in `vilnius-media-v2` is an explicit application presentation allowlist,
separate from canonical photo rights metadata and historical seed imagery. New records
need deliberate approval; lack of exact photography alone no longer excludes the current
26 verified records. See D-028 and `SAVED_PLACES.md` for versioned policy evidence.

Stage 9 adversarial follow-up (2026-09-05): ordinary clients can update only
`profiles.display_name` and `profiles.avatar_path` under owner RLS. Profile creation
and contributor status are database-controlled. Migration `20260905001000` changes
privileges only; generated relation/function types and seed data remain unchanged.

## Stage 10 addition — community workflow data

Stage 10 extends the existing `submissions`, `submission_votes`, `reviews`,
`review_traits` and `reports` tables rather than duplicating them. Constrained lifecycle
columns, monotonic revisions, evidence URLs, correction base snapshots, moderator feedback
and visit context make each workflow auditable. One review per author/place and one current
vote per actor/submission are database invariants. Community rows never share canonical
place identity merely because a moderator accepts them for later curation.

`private.moderator_accounts` is the trusted allowlist;
`private.community_operations` is the per-actor idempotency ledger; and
`private.community_audit` is the append-only transition/content history. Direct DML grants
are revoked from ordinary roles. Fixed-`search_path`, schema-qualified
`community_command` and `community_read` functions authenticate the caller, enforce
audience and state, and project minimum required fields. Reports, moderator notes, draft
proposals and correction proposals remain private to their documented audiences.

Published review projection retains the exact sample count and individual verbal
assessment; it does not persist or expose a timeless community score. Optional `quiet`,
`atmospheric` and `unexpected` observations stay review evidence and do not update canonical
traits. `accepted_for_curation` is terminal evidence in this stage—there is intentionally no
canonical-application relation or function. See `COMMUNITY_MODERATION.md` for transitions.

## Stage 11 addition — durable story semantics

The pre-existing `collections`, `collection_places`, `routes`, `route_points`, and
`events` tables remain the normalized entities. Stage 11 adds provenance/revision fields,
stable public slugs, stronger checks and retry-safe command boundaries rather than new
generic content tables.

Collections distinguish `editorial` from `member` provenance and allow only `private` or
`public` visibility. A member owner is required; an editorial record uses an explicit
curator label without inventing an auth user. `collection_places.position` is contiguous
and unique inside its parent. A private operation ledger retains command payload hashes
and results for safe replay. Collection item membership remains unique by collection/place.

Routes use the same provenance split, but only editorial routes may be publicly published
in Stage 11. A linked route point takes geography from its canonical place; only a
geographic-only stop owns `route_points.location` and a label. Stored path geometry is an
optional bounded SRID 4326 LineString. Expected duration/distance require an estimate note
and are authored claims; any calculated path length describes geometry only.

Events retain instants in `starts_at`/`ends_at` plus the original IANA `time_zone`. Their
explicit lifecycle (`scheduled`, `postponed`, `cancelled`) remains separate from derived
upcoming/ongoing/past status. Publication and moderation gates remain independent. Source
kind/provider/identity/URL, observation/publication timestamps, organizer, venue context,
and an optional canonical place link preserve provenance. Stage 11 has individual event
instances only—no recurrence expansion or aggregation model.

Child-row RLS is derived from the visible parent, not merely the existence of a hidden
parent. Direct member DML is revoked in favor of authenticated, schema-qualified commands;
trusted maintenance remains separate. See `COLLECTIONS_ROUTES_EVENTS.md` for the complete
ownership, ordering, time, and URL contract.

## Sources

- [Supabase PostGIS guide](https://supabase.com/docs/guides/database/extensions/postgis)
- [Supabase Row Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security)
- [Overture Places guide](https://docs.overturemaps.org/guides/places/) and [place schema](https://docs.overturemaps.org/schema/reference/places/place/)
- [Overture attribution and licensing](https://docs.overturemaps.org/attribution/)

## Stage 12 addition — hardened mutation and deletion boundaries

Authenticated clients can no longer write profile settings, preferences, onboarding state,
recommendation interactions, Saved, collections/routes, or community workflows through raw table
DML. Public wrappers validate actor, command keys, payload size, domain values, optimistic revision,
idempotency, and quotas before private implementations mutate data. Anonymous profile enumeration
is removed; an authenticated profile row is owner-only.

V1 account deletion is an operator workflow. `private.prepare_account_deletion(uuid)` clears
nullable staff/contributor references and removes reports, votes, reviews, submissions,
interactions, member collections/routes, and moderator assignment; Auth deletion then cascades
profile settings, preferences, onboarding, and Saved. Pseudonymous community audit rows may be
retained only under an approved policy. See `SECURITY_RELEASE_REVIEW.md`.
