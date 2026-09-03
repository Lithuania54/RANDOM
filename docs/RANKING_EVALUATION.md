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
