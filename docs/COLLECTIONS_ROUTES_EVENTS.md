# Collections, Authored Routes, and Event Foundations

## Stage 11 boundary

Stage 11 preserves three distinct kinds of real-world story:

- a **collection** is an intentionally ordered group of canonical places;
- an **authored route** is an ordered spatial narrative, not a navigation result;
- an **event** is one verified, time-bounded happening.

Saved places remain the private “remember this” state. Collections do not replace them.
Routes are never optimized, and events are not aggregated or scraped. None of these
domains changes `vilnius-rank-v1.1` or the existing meaning of the Tonight Lens.

## Collections

The Stage 5 `collections → collection_places → places` model remains normalized.
Collections use stable UUIDs and immutable globally unique slugs. Renaming a collection
therefore does not break `/collections/[slug]`. Visibility is deliberately limited to
`private` and `public`; there is no unlisted or collaborative editing mode.

`provenance_kind` distinguishes product editorial collections from member-owned ones.
Editorial records have a named product curator and no pretend user account. Member records
derive their owner from the caller session. Public pages identify that provenance instead
of presenting every collection as official editorial work.

Positions are contiguous zero-based integers. Add, remove, and reorder commands lock only
the target collection and rewrite only its items. Reorder submits the complete current
place membership, rejecting missing or duplicate items. A private actor/operation ledger
makes retries idempotent and rejects operation IDs reused with another payload.
Collections are capped at 100 items so a single locked rewrite stays deliberately bounded.

Authenticated collection writes follow Server Action → repository → database command.
Direct client DML is revoked. Owners can create, edit metadata, add/remove/reorder places,
change visibility, and archive their own active collections. Archive is the restrained
removal behavior; it hides a collection without erasing its provenance.

## Authored routes

The Stage 5 route tables remain the source model. An editorial route has trusted product
provenance and may be public. A member route has an authenticated owner and remains a
private draft in Stage 11, preventing arbitrary records from appearing product-curated.

Route points have a durable authored order. A place-linked stop resolves its map position
from the current canonical place; the point row is not a competing geographic authority.
A geographic-only stop instead owns a bounded Vilnius point and label. An optional route
`LineString` is authored content, limited in size and extent. When it is absent, the map
may connect the ordered stops only as a visibly labelled **story connector**.
Routes are capped at 100 stops; Stage 11 does not claim that this limit is a practical tour.

Expected duration or distance is optional authored metadata and requires an explanatory
estimate note. The UI labels it “Editorial estimate.” Geometry length, when an authored
path exists, describes that stored line only; it is not road distance or live travel time.
No fastest/shortest route, traffic, directions, or stop reordering exists.

The accepted Lukiškės Prison 2.0 → MO Museum → Užupis Art Incubator → Bernardine Garden
Journey is the first database-backed editorial route. Explore consumes its stored order
when available and retains the established fixture only as an explicit repository-failure
fallback. The same one-map Journey, Found progress, Lens state, and browser history remain.
`/routes/[slug]` is the independent factual route URL.

## Events and civil time

Events store start/end instants as `timestamptz` and retain an IANA zone such as
`Europe/Vilnius` for civil-time rendering. Database validation requires a real timezone,
start before end, a bounded maximum duration, a visible linked canonical place or valid
Vilnius venue override, and safe HTTPS provenance. Stage 11 stores individual event
instances; it does not implement RRULE or recurrence expansion.

Lifecycle (`scheduled`, `postponed`, `cancelled`) is distinct from clock classification:

- `upcoming`: now is before `starts_at`;
- `ongoing`: `starts_at ≤ now < ends_at`;
- `past`: now is at or after `ends_at`;
- `postponed` or `cancelled`: explicit source-backed lifecycle overrides the clock label.

Only `published` and `approved` events are public. Past or cancelled published records may
remain addressable as honest history; list/current queries must not call them current.
Every event retains organizer, source kind/provider, source event identity where present,
source URL, observation/publication time, and moderation/publication state. A submitted URL
is never verification by itself. Price context is retained as source-backed text rather than
normalized or inferred commerce data.

The first production record is the official 13 September 2026 Swedbank Vilnius Marathon
instance. Its preliminary programme supplies the bounded local schedule; the organizer’s
official programme remains the attributed source. Alternate time and lifecycle states are
development-only specimens, not invented public activity.

## RLS, reads, and caching

Anonymous readers receive only active public collections, approved published editorial
routes, and approved published events. Owners can read and manage their private collections
and private draft routes; another member cannot. Editorial route/event mutation remains a
trusted maintenance responsibility. Child rows cannot be read through a hidden parent.

Mixed public/private slug routes are request-time, session-aware pages with no shared
cache. Repository reads batch collection items and route stops rather than issuing one
request per child. Public caching can be separated later only with a purpose-built public
projection that cannot resolve private records.

## Product and accessibility contract

Public pages keep the editorial hierarchy: origin, story, ordered places/stops, then map or
utilities. Management uses semantic forms and ordered lists, visible focus, keyboard and
44px touch controls. Route maps have an ordered text equivalent. Event date/time, timezone,
venue, lifecycle, and provenance are text, never color-only. Primary surfaces are verified
at 390×844 and 320px.

Development-only specimens cover public/private/reorder/empty collections; authored path
and connector routes; selected stops; upcoming/ongoing/past/cancelled events; linked venues;
and error states. Their routes must return 404 from a production build.

## Verification and limitations

Stage 11 requires unit/rendering tests, pgTAP authority and invariant tests, real caller
sessions, local Chrome flows, Stage 4–10 regression suites, schema/type/seed/parity drift,
shadow replay, production route/privacy checks, and honest local query measurements.

The current corpus is intentionally small. There is no collaboration, route optimization,
turn-by-turn navigation, recurrence engine, broad event aggregation, live scraping, event
map-marker batch, recommendation V2, social feed, or automatic community-to-canonical
application. Production screen-reader/device certification, deployed Web Vitals, alerting,
moderator/content operations, source refresh policy, and event expiry operations remain a
Stage 12 handoff rather than a Stage 11 completion claim.

## Stage 12 release hardening — 2026-09-08

Collection and route writes now pass public wrappers that cap JSON at 16 KiB, allow only the keys
for the named command, require an authenticated actor, then call private Stage 11 implementations.
Actor/revision/idempotency/ordering/publication rules remain unchanged. Anonymous direct story
reads remain bounded projections.

Direct URLs now distinguish absence from dependency failure. A missing/private/unpublished row is
404; Supabase/contract failure reaches the generic error surface. Only Explore has an explicit
frozen editorial-route outage fallback, and a successful null never revives unpublished content.
The event source remains a single IANA-zoned instance and becomes past after its stored end instant;
weekly/daily verification and immediate cancellation/postponement updates are in the runbook.

## Product simplification — 2026-09-21

The route model and existing authored Journey remain valid, but route creation is no longer presented
as a primary Explore task. The production Browse surface removes “Make me a journey” and the selected-
place “Enter journey” action. Existing direct `?mode=journey` links still render the authored route and
its Found/next-stop behavior, and `/routes/[slug]` remains the independent factual story URL. The
development-only visual review also removes its redundant Routes chapter. This changes navigation and
task emphasis only; no route rows, repository contracts, migrations, or provenance are deleted.
