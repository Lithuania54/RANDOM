# Recommendation Engine V1

## Implemented boundary

**Current Stage 9 contract:** `vilnius-rank-v1.1` retains the Stage 8 priors and uses
`vilnius-media-v2`: 26 eligible canonical discoveries, eight exact photographs and
eighteen approved no-photo presentations. Current private saves supply the existing
behavior factor; unsave cancels that evidence. The following sections through
“Known limits” preserve the original Stage 8 baseline. Their eight-place and local-save
statements describe that historical stage. The Stage 9 follow-up below is current.

Stage 8 is deterministic TypeScript over bounded Stage 5 PostGIS candidates. The active version is **`vilnius-rank-v1`**. Version-controlled `rank-config.ts` identifies factor weights, distance curve, evidence policy, qualitative thresholds, diversity, exploration, stability, and the frozen `vilnius-taste-v1` input. Lens copy and rank modifiers share `lenses.ts`.

`/explore` is forced dynamic. A server-only service retrieves candidates, validates hard eligibility, reads only the current session's RLS-protected preferences/interactions, ranks every Lens, and serializes product-safe views. Raw preferences, numeric scores, reliability, and factor diagnostics never cross into Explore. Development-only `/design-review/ranking` exposes diagnostics for product review.

```text
request context + current session
  → discoveries_near (PostGIS, 15 km, limit 100)
  → public place/trait enrichment
  → hard display eligibility
  → available feature calculation
  → renormalized weighted score
  → evidence reliability
  → deterministic diversity/exploration rerank
  → 8 product results + reasons + rank version
```

## Inputs and hard eligibility

Production V1 knows the selected Lens, a documented central-Vilnius anchor, a 15 km radius, signed preferences when authenticated, and actual recorded interactions. Budget, duration, mobility mode, mood, live opening state, and event state remain unknown. `Tonight` means evidenced night-suitability/atmosphere only; it never means “open tonight.”

`discoveries_near` removes unpublished, rejected, unverified, permanently closed, and out-of-radius rows before TypeScript. The domain repeats explicit eligibility flags and additionally requires complete editorial/source fields plus an approved exact-place photo. The current RPC returns 26 published rows; eight pass the production display gate. A score can never restore a blocked row. Database failure uses a labeled deterministic fixture fallback; preference failure retains the PostGIS pool and falls back to anonymous-safe factors.

## Factors and missing evidence

| Factor | Prior | Current evidence |
| --- | ---: | --- |
| Taste match | .32 | Current explicit onboarding/manual preferences and place traits |
| Context fit | .18 | Shared Lens definition and audited positive traits |
| Quality | .12 | Editorial completeness, exact-place media, known price context, two sources |
| Distance fit | .12 | PostGIS geodesic distance from the current anchor |
| Novelty | .10 | Actual recent impressions/opens/visits, otherwise a documented discovery prior |
| Behavior fit | .08 | Available only for explicit saved/liked/visited/dismissed/disliked evidence |
| Community confidence | .08 | Verification, moderation, provenance class, and source count; no fake votes |

Unavailable factors do not receive zero. Their weights are removed and remaining available weights are renormalized. Separately:

```text
coverage = Σ(base weight × available factor confidence)
reliability = 0.72 + 0.28 × clamp(coverage)
final score = renormalized base score × reliability
```

The `0.72` floor keeps cold start useful without disguising uncertainty. Scores remain internal. Product surfaces use `Strong match`, `Worth a look`, or `A different direction` and 1–3 factual reasons.

## Taste, context, and distance

Taste uses only overlapping supported dimensions. For each overlap:

```text
compatibility = (1 + userValue × placeValue) / 2
weight = userConfidence × effectivePlaceConfidence
tasteMatch = weighted mean(compatibility)
```

User values are signed, so `quiet +0.8` yields `0.9` compatibility with a quiet place while `quiet -0.8` yields `0.1`. Absence of a place trait is not treated as its opposite. Seed place confidence is currently null; curated/source-rule presence receives a conservative versioned `0.65` ranking prior rather than rewriting seed evidence.

Lens context starts from a restrained baseline, adds configured preferred traits, and subtracts configured suppressed traits. Lenses also modify factor weights and distance tolerance. Distance is quantized to 250 m for stability, then uses:

```text
exp(-((quantizedDistance / (3500 × lensTolerance)) ^ 1.25))
```

This affects 12% of the prior and never claims travel time.

## Diversity, exploration, and stability

The greedy reranker penalizes repeated category, neighborhood, and candidates within 350 m, with a soft maximum of three per category when alternatives exist. When supply exceeds output, the last slot may be replaced by a high-quality eligible candidate outside the strongest taste pattern. The policy is deterministic and cannot bypass eligibility.

Stability comes from 250 m distance buckets, a `.004` near-tie band, quality/distance/stable-ID tie breaking, and selected-item pinning while still eligible. Markers update imperatively through the existing adapter; Lens, selection, rail, list, Journey, and Back do not remount Mapbox. Journey remains a fixed authored four-stop connector and is not dynamically routed.

## Reasons and result contracts

The domain result contains rank, version, internal score, reliability, factor contributions, structured reason codes, qualitative band, and exploration state. `toRankedDiscoveryView` strips diagnostics before serialization. Authored templates render `taste_trait_match`, `lens_trait_fit`, `nearby_distance`, `curated_evidence`, and `novel_direction`. A reason is emitted only from present scoring evidence; no LLM or generic generated copy is used.

## Instrumentation and privacy

The typed endpoint accepts `discovery_impression`, `discovery_opened`, and reserved explicit `discovery_dismissed`. Closing detail is not misclassified as dismissal. Stage 9 saves remain local and are not persisted. Impressions are deduplicated by session + rank version + Lens + discovery; database idempotency protects refresh/retry. Stored context includes rank version/position, Lens, qualitative label, reason-code names, exploration state, and city-level context—never raw taste, internal score, or precise location. Anonymous calls are acknowledged without private writes.

Normal ranking uses the caller's cookie session and publishable key. User A cannot read User B preferences or interactions; anonymous users cannot read either relation. No service credential exists in application ranking code.

## Performance and evidence

Twenty warm local development requests against 26 PostGIS candidates recorded:

| Phase | Median | p95 |
| --- | ---: | ---: |
| Candidate retrieval + enrichment | 49.77 ms | 68.91 ms |
| Feature calculation | 0.13 ms | 0.18 ms |
| Diversity rerank | 0.06 ms | 0.14 ms |
| Total | 49.94 ms | 69.11 ms |

This is local small-corpus evidence, not a production-scale claim. Tests cover determinism, score bounds, signed negatives, missing factors, hard eligibility, reason grounding, diversity, exploration, selected stability, stable ties, and small movement. Real sessions prove the 26-row RPC pool and persisted `vilnius-taste-v1` preferences change results while RLS holds. Browser flows cover cold start, two profiles, Lens rerank, preference revision, safe fallback, event writes, and one Mapbox initialization.

## Known limits

- Only eight records currently meet the exact-media production gate, so all eight surface and exploration changes order rather than membership.
- Outdoor/active, experimental, food-led, social, atmospheric, and night-friendly supply is thin; `Tonight` has no live eligibility.
- Place traits are one-sided presence with null stored confidence; the conservative rank prior needs content-owner calibration.
- Behavior fit is normally unavailable until meaningful explicit interaction evidence exists. Repeated impressions/opens primarily affect novelty.
- Numeric match display remains blocked pending UX calibration. Learned weights, embeddings, collaborative filtering, pgvector, and model-generated reasons remain out of scope.

## Stage 9 supersession — historical checkpoint (2026-09-04)

The preceding eight-record results describe Stage 8, not the revised policy. D-028
supersedes only its exact-photo gate: approved exact photography OR an explicitly
approved no-photo presentation now satisfies the media requirement. `vilnius-media-v2`
lists the 26 audited places; `vilnius-rank-v1.1` records the eligibility revision with
unchanged scoring weights and priors. Exact photography retains its positive quality
contribution. Publication, verification, moderation, operation, distance and source
completeness are unchanged. Real PostGIS supply/profile re-evaluation is pending Docker
startup recovery. Durable saves and unsave-signal cancellation are not implemented yet.

### Stage 9 follow-up: implemented and evaluated

The preceding checkpoint is superseded, not erased. Docker recovery restored the local
database; the real supply comparison reports 26/26 eligible, with 8 exact images and 18
explicitly approved no-photo layouts. Scores use the same priors; only eligibility and
correct save/unsave semantics are revised in `vilnius-rank-v1.1`.

Behavior enrichment now reads the caller's current saved rows in one batch and excludes
historical save/unsave replay. Current saves use the existing behavior feature; unsave
cancels that signal without becoming dislike. The pure ranker regression also proves this
distinction. Immediate Save updates account state only; it does not trigger a new ranking
bundle or Mapbox initialization. All original Stage 8 invariants remain required.

Final verification passes the 102-test application suite (including ranking invariants),
the real-session ranking integration and all seven Stage 8 browser regressions. Expanded
supply and current-save behavior explain the expected changes; no scoring bug or broad
weight retune was introduced. See `STAGE_9_REPORT.md` for the complete gate matrix.

## Stage 10 boundary — community evidence is not a rank signal

Stage 10 adds moderated community reviews and proposal confirmations without changing
`vilnius-rank-v1.1`, its weights, priors, candidate eligibility, reasons or exploration
policy. A published review remains labelled evidence with its true sample count; proposal
votes remain moderation context. Neither is joined into rank features, canonical place
traits or media eligibility. A single review or confirmation therefore cannot move a
Beacon, alter a Lens result or manufacture a confidence claim. Any later community-derived
rank factor requires a separate calibrated version, minimum-sample policy and evaluation.

## Stage 11 boundary — stories and events do not retune V1.1

Collections are authored groupings, routes are ordered editorial stories, and events are
verified temporal records. None is added to candidate scoring, eligibility, behavior,
reasons, diversity, or exploration in Stage 11. Opening a collection/route/event is not
silently recorded as place affinity. The existing database-backed Journey may supply its
stored stop order while each stop retains its normal ranked discovery representation.

The real event foundation does not redefine the Tonight Lens: Tonight continues to mean
night suitability. Event pages identify actual start/end instants and civil timezone as a
separate factual signal. A future event-aware ranker requires a new version, expiry policy,
candidate design, calibration, and instrumentation review.

## Stage 12 instrumentation and resilience boundary

Authenticated recommendation events now enter through `record_recommendation_event`, not raw
interaction inserts. The RPC allowlists event/lens/version/match/reason values, resolves only a
visible canonical place, caps rank/reasons/operation length, locks per actor, deduplicates operation
IDs, and limits 120 events/minute and 2,000/day. It stores a fixed Vilnius city anchor—never raw
coordinates, taste vectors, or moderator/report content.

The HTTP route rejects bodies above 4 KiB and extra keys, returns generic failure/rate responses,
and logs no payload. Technical Web Vitals is a separate opt-in metric-only stream. Personalized
ranking remains deterministic V1.1; database failure uses the documented generic/fallback behavior
and does not retune or introduce recommendation V2.
