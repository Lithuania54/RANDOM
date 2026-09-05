# Stage 8 Ranking Evaluation

## Review setup

The development-only route is `/design-review/ranking`. Every profile below uses the same real 26-row PostGIS pool, central-Vilnius context, `For You` Lens, eight exact-media eligible candidates, and `vilnius-rank-v1`. Profile labels are deterministic fixtures, not public users. Full diagnostic captures are under `artifacts/stage-8/ranking/`.

## Golden profile comparison

| Development profile | Top five observed results | Why the order moves |
| --- | --- | --- |
| Cold Start | Užupis Art Incubator; Energy and Technology Museum; Bastion; Halės Market; MO Museum | Context, distance, verified quality, novelty prior, and diversity only |
| Quiet Architecture | Energy and Technology Museum; Bastion; Užupis Art Incubator; National Gallery; Bernardine Garden | Positive quiet/architecture/history evidence and negative social evidence materially enter taste |
| Experimental Culture | Užupis Art Incubator; Energy and Technology Museum; MO Museum; Bastion; National Gallery | Experimental, art-led, and unexpected overlaps move culture candidates forward |
| Outdoor Active | Užupis Art Incubator; Energy and Technology Museum; Bastion; Halės Market; Bernardine Garden | Bernardine gains on outdoor/active evidence, but eligible supply is too thin for a distinct top four |
| Social Food | MO Museum; Halės Market; Energy and Technology Museum; Bastion; Užupis Art Incubator | Halės gains the only strong food/social overlap; atmosphere, distance, and diversity keep alternatives present |

Fixtures are regression-tested by invariant rather than freezing every position: same input/version repeats, profile top-four order differs where supply supports it, and every reason maps to real evidence. This avoids treating provisional priors as scientifically calibrated truth.

## Findings

The person now changes the world, not just hidden numbers: Quiet Architecture and Experimental Culture have different top-four orders; the all-A versus all-B persisted Stage 7 browser profiles differ; revising the same account from all-A to all-B changes its top four. Lens changes also reorder the semantic field without recreating Mapbox.

The main limitation is content supply, not an algorithm exception. The exact-media gate leaves one food-led place, few active/outdoor records, one night-friendly trait in the full corpus, and no reliable live opening/event evidence. Outdoor Active therefore moves Bernardine upward but remains close to cold start. Social Food moves Halės strongly but cannot produce a broad food/social field. Do not distort weights to hide these gaps.

## Product-review questions

1. Accept the `vilnius-rank-v1` priors and `0.65` curated trait-confidence prior as calibration starting points?
2. Keep exact-place media as a hard Explore gate even though it limits current output to eight?
3. Accept `Tonight` as night-suitability only until opening/event evidence exists?
4. Prioritize verified outdoor/active, food/social, experimental, and night-suitable content before tuning weights?

## Stage 9 evaluation checkpoint — 2026-09-04

Owner review accepts the V1 priors and Tonight limitation but rejects the exact-photo
hard gate (D-028). The new explicit presentation allowlist contains 26 audited records:
eight exact photos and eighteen intentional no-photo compositions. These are policy
unit-test counts, **not yet a measured PostGIS rank-eligible result**.

`scripts/evaluate-stage9-supply.ts` compares the old gate and revised gate with the same
ranker and five Stage 8 profiles, writing a separate `artifacts/stage-9/supply-evaluation.json`.
Run with `node scripts/with-local-supabase.mjs exec tsx scripts/evaluate-stage9-supply.ts`.
Execution is pending: Docker Desktop cannot initialize its `sailor-ingest.sock` runtime
socket. Do not invent after-counts, timings, profile improvements or browser evidence.
The original Stage 8 findings and images above are preserved.

### Measured follow-up after recovery

`artifacts/stage-9/supply-evaluation.json` records an actual local PostGIS/publishable-key
comparison before save implementation: **8 → 26 eligible; none blocked**. Categories:
art 6, culture 2, food 2, history 6, nature 5, viewpoint 4, walk 1; no dedicated architecture
category, although 11 records have the architectural trait. Traits: active 5, architectural
11, art-led 8, atmospheric 4, experimental 2, food-led 2, historic 15, local 4,
night-friendly 1, outdoor 14, quiet 12, social 4, unexpected 10.

The five profiles previously contained the same eight places with different ordering.
They now differ in membership. Experimental Culture brings SODAS 2123 into second place;
Social Food ranks Senatorių Passage first; Quiet Architecture includes Subačius Viewpoint
and Open Gallery. Outdoor Active gains different candidates but is still influenced by
distance and missing taste overlap under the unchanged V1 priors. This is improved supply
and differentiation, not proof of optimized recommendations. Food, experimental and
night-friendly breadth still needs editorial work, and Tonight still has no live status.

Separate review captures are under `artifacts/stage-9/screenshots/14-ranking-*.png`.
The old Stage 8 captures and results remain unchanged. A new unsave regression explains
the only behavioral correction: a later unsave removes prior saved influence, rather
than leaving an old positive event active or converting it to a negative preference.

### Final Stage 9 verification

All 12 ranker tests and the rest of the 102-test application suite pass. Real-session
ranking over all 26 PostGIS candidates and the seven Stage 8 browser regressions pass,
including profile differentiation, revision, Lens, fallback and canonical instrumentation.
Current-save/unsave behavior is covered separately by database, real-session and browser
tests. See `STAGE_9_REPORT.md` for measurements and all 29 cross-stage/production browser
results. Inspector timings are diagnostic local observations, not an optimized-ranking
claim or a substitute for production/physical-device performance measurement.
