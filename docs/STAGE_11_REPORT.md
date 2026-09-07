# Stage 11 — Collections, Authored Routes, and Event Foundations

Status: implementation and local verification complete on 2026-09-07, ready for product-owner
review. Stage 10 commit `190e589` is the accepted baseline. Stage 12 has not begun. Detailed
contract: `COLLECTIONS_ROUTES_EVENTS.md`; captured evidence: `../artifacts/stage-11/README.md`.

1. **Git commit/status.** Delivered as one isolated commit named
   `Add Stage 11 place story foundations`; no Stage 12 work or `.codex` changes are included.
2. **Schema changes.** Migration `20260906001200_collections_routes_events.sql` extends the
   Stage 5 relations, adds private operation ledgers, validates Vilnius geometry and HTTPS
   provenance, installs session-aware read/command RPCs, and seeds reviewed editorial records.
   Clean shadow replay reports no drift in `public`, `private`, or `ingest`.
3. **Collection model.** `collections → collection_places → places` stays normalized. Items
   reference accepted canonical places; Saved remains a separate singular private memory.
4. **Ownership/visibility.** Editorial records are ownerless with a real curator label. Member
   ownership is session-derived. Visibility is only `private` or `public`.
5. **Ordering strategy.** Zero-based positions remain contiguous under a target-parent lock.
   Complete reorder membership is required; collection size is capped at 100 items.
6. **Mutation/idempotency.** Authenticated Server Actions call scoped command RPCs. Private,
   actor-keyed ledgers replay identical operation IDs and reject changed intent.
7. **Public collection URL.** `/collections/[slug]` is independently addressable. Slugs are
   globally unique and immutable through later title changes.
8. **Route model.** Routes contain provenance, mode, optional authored estimates/path, and up
   to 100 ordered stops. Stops can reference a canonical place or own a labelled Vilnius point.
9. **Route/path semantics.** A linked place's current database coordinate is authoritative. A
   validated SRID 4326 LineString is an authored path; otherwise the line is a story connector.
10. **Duration/distance semantics.** Duration and distance are optional author statements and
    require an estimate note. Stored geometry length is disclosed separately and never called
    travel, road, shortest, or live distance.
11. **Authored route demonstrated.** “Four versions of Vilnius” orders Lukiškės Prison 2.0,
    MO Museum, Užupis Art Incubator, and Bernardine Garden as one editorial narrative.
12. **Journey integration decision.** Explore Journey consumes that stored route when the
    repository succeeds and retains the accepted frozen fixture only as a failure fallback.
13. **Route URL/history.** `/routes/four-versions-of-vilnius` works directly. Explore preserves
    the existing Journey/Browse URL state, native Back behavior, Found state, and map host.
14. **Event model.** Events are individual source-backed instances with bounded instants,
    venue, organizer, price context, publication/moderation state, and source identity.
15. **Timezone implementation.** Absolute start/end values use `timestamptz`; the IANA zone
    `Europe/Vilnius` is retained and rendered for the event's civil-time meaning.
16. **Event status classification.** `scheduled`, `postponed`, and `cancelled` are factual
    lifecycle states; `upcoming`, `ongoing`, and `past` are separately derived clock phases.
17. **Provenance.** Editorial/member/external origin, organizer, source provider/event ID,
    official URL, and observation/publication timestamps survive the public projection.
18. **Recurring-event decision.** Stage 11 stores one event instance per occurrence. It adds no
    RRULE expansion, scraper, broad feed, or invented recurring records.
19. **Tonight/ranking boundary.** `vilnius-rank-v1.1`, its priors, and the suitability meaning
    of Tonight are unchanged; collections, routes, and events do not enter ranking.
20. **RLS evidence.** Nine pgTAP files pass 221 assertions. Six real-session scripts pass auth,
    onboarding, ranking, Saved, Community, and Stage 11 owner/other/anonymous boundaries.
21. **Privacy/cache evidence.** Mixed-visibility collection and route pages are dynamic and
    session-aware. Production E2E verifies private records do not resolve for other/anonymous
    callers and account responses use private, no-store caching.
22. **E2E results.** Stage 11 development E2E passes 2 tests covering flows A–F; the production
    suite passes its public/private/review-boundary test. The recurrence non-goal closes flow G.
23. **Mapbox continuity.** Browser evidence proves route stop focus and the database-backed
    Journey use the established spatial surface; Explore retains exactly one Mapbox canvas.
24. **Mobile/accessibility evidence.** 390×844 route and 320px collection/event captures show
    no horizontal overflow and usable 44px controls. Ordered text alternatives, semantic forms,
    headings, lists, `time`, status text, visible focus, and reduced-motion behavior are retained.
25. **Performance.** On the local seeded corpus, 20 caller-session samples each measured:
    collection median/p95 14.27/18.47 ms, route 14.48/22.64 ms, event 14.06/19.80 ms. These are
    batched query-shape measurements, not deployment-scale Web Vitals claims.
26. **Regression results.** Formatting, warning-free lint, strict typecheck, 24 Vitest files / 124
    tests, build, DB lint/types/seed/parity, and Stage 4–10 browser suites pass. Dev browser totals
    are 32 tests across Stages 4–11; three production tests also pass.
27. **Deployment/release limitations.** No deployed device, screen-reader, Web Vitals, backup,
    alerting, or rollback certification is claimed. Source refresh/expiry, content operations,
    moderation capacity, and abuse controls remain release-readiness work.
28. **Product decisions requiring my approval.** Approve or revise member-public collections,
    editorial-only public routes/member-private drafts, immutable global slugs, labelled authored
    estimates, and individual-event-only scope. These are recorded in D-032.
29. **Recommended Stage 12 prompt.** “Begin Stage 12 release readiness only after accepting the
    Stage 11 report and D-032. Preserve the three distinct story models, anonymous Explore,
    `vilnius-rank-v1.1`, the one-map experience, caller-session RLS, source provenance, and all
    Stage 11 non-navigation/non-aggregation claims. Audit accessibility, performance, privacy,
    security, devices/browsers, operations, monitoring, backups, rollback, and content freshness;
    do not redesign Explore or broaden product scope without a separately recorded decision.”
