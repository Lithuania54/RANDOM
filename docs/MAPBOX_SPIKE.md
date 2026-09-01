# Mapbox Editorial Earth Spike

## Status

Stage 3's Editorial Earth foundation remains useful transition evidence, but its sterile total effect and D-014 camera were rejected. The product owner accepted Bright Pocket in D-017, and Stage 3.9 propagates that treatment into the real `/explore` route with Browse, authored Journey, selection, and semantic-list states. Stage 4 remains blocked; physical mid-range thermal profiling remains a release gate.

The direct persistent integration, four map treatments, geographic Beacons, selection camera, quality tiers, fallbacks, instrumentation, review page, original Stage 3 screenshot matrix, and automated tests are complete. Stage 3.5 adds three geographic scales, eight serious camera candidates, responsive camera behavior, progressive Beacon disclosure, separated terrain/3D controls, and dev-only camera metadata. The six final Stage 3.5 token-backed captures, fresh browser metrics, and a mid-range physical-device thermal session remain gates.

## Research constraints

The spike follows the current official [Mapbox Standard configuration](https://docs.mapbox.com/map-styles/reference/standard/), [Marker](https://docs.mapbox.com/mapbox-gl-js/api/markers/), [fog](https://docs.mapbox.com/mapbox-gl-js/example/add-fog/), and [terrain](https://docs.mapbox.com/style-spec/reference/terrain/) guidance. Standard configuration is applied through the `basemap` import: light preset, theme, label visibility, pedestrian roads, and granular 3D objects. Attribution remains enabled. Coordinates remain `[longitude, latitude]`. `mapbox-gl@3.29.0` stays pinned.

## Implemented architecture

`WorldScene → MapboxSpatialSurface → MapboxAdapter` is the only map path. `MapboxSpatialSurface` is a dynamically loaded client boundary. The adapter owns one Mapbox instance, events, camera, terrain, fog, sources, layers, marker hosts, metrics, geolocation, resize, and cleanup. React owns lens, selected discovery, list state, and semantic content.

Nine ranked React Beacons are portaled into geographic DOM marker hosts. A related GeoJSON circle layer preserves the future high-volume path. Treatment, light, quality, lens, selection, and ranked-set updates are imperative and do not remount the map. The dev-only review surface is `/design-review/mapbox`; `?clean=1&scale=<city|district|local>&study=<candidate>&light=<preset>&quality=<tier>&terrain=<0|1>&selected=<0|1>` produces controlled evidence without development overlays.

## Four token-backed treatments

| Candidate | Camera | Standard theme | Signal | Assessment |
| --- | --- | --- | --- | --- |
| A · Natural Editorial | z13.25 / p46 / b−10 | faded | forest | Most natural and familiar; less ownable |
| B · Monochrome Earth | z13.1 / p34 / b0 | monochrome | cobalt | Best photo/Beacon contrast; city context too faint |
| C · Soft Realistic | z13.65 / p62 / b24 | default | vermilion | Strongest immersion; green and perspective dominate |
| D · Contemporary Atlas | z13.45 / p42 / b−28 | faded | cobalt | **Recommended:** best total orientation, restraint, and responsiveness |

The review page also exposes zoom, pitch, bearing, dawn/day/dusk/night, separate 3D and terrain switches, and high/medium/low quality. D is now a provisionally approved working component; the closer Pocket World composition remains the open product decision.

## Stage 3.5 camera study

| Candidate | Scale | Camera | Purpose |
| --- | --- | --- | --- |
| City overview | city | z14 / p45 / b−12 | quiet city orientation |
| City river axis | city | z14.25 / p55 / b−32 | use the Neris as a physical axis |
| District northwest | district | z14.5 / p60 / b−28 | earliest useful building volume |
| District river oblique | district | z14.75 / p65 / b−48 | test stronger depth and orientation cost |
| Local quiet | local | z15 / p62 / b−24 | widest place-sized model |
| **Local model** | local | **z15.25 / p67 / b−32** | **working winner: depth with 1–2km context** |
| Local deep | local | z15.5 / p70 / b−15 | stronger mass, narrower discovery field |
| Local intimate | local | z16 / p72 / b−42 | architectural fragment boundary |

The local scale most clearly communicates “a personalized world around me” and feels least like a conventional Google Maps city overview. City is best for orientation but remains map-like; district is a useful continuity state; local makes architecture, vegetation, lighting, and Beacon depth participate in product identity. This conclusion is an implementation proposal pending the six visual captures and product-owner review.

## Behavior and capability tiers

- Explore moves city z14 → district z14.65 → local z15.25 without a flyover. Selection eases to the true coordinate at desktop z16.05 / p68 / b−26 or mobile z15.7 / p62 / b−27 with layout-aware padding; close restores the current Explore camera. Reduced motion sets duration to zero.
- Geolocation is requested only after `Locate me`; success is session-only and denial returns to central Vilnius.
- High enables detailed 3D. Terrain is separately opt-in, high-only, and restrained to 0.3×; the recommendation leaves it off because central Vilnius is relatively flat and building/object depth contributes more than elevation. Medium removes detailed 3D and terrain; low disables both and simplifies atmosphere.
- POI, transit, indoor, admin-boundary, landmark-icon, and landmark-icon-label noise is off. Place and road labels remain for orientation. Standard's `showRoadLabels` also controls road shields, so shields cannot be independently removed without a custom style.
- Beacon markers use 2m altitude, `occludedOpacity: 0.28`, viewport alignment, subtle broad/near scaling, and top-three place-name disclosure only at close zoom. Desktop keeps nine visible; mobile limits the geographic field to six while retaining all nine semantically.
- Loading, token-missing, WebGL-unsupported, error, and ready states have explicit UI. The semantic nine-item index remains available without WebGL.
- Aperture Beacons are the provisional primary form. Orbit and quiet-ring alternatives remain on the review page.

## Token-backed evidence

Browser verification used desktop and 390×844 mobile viewports. Clean A/B/C/D maps, D at day/dusk/night, desktop and mobile low-quality studies, desktop Explore/selected/list, mobile Explore/selected, and selected-layout alternatives are stored in `artifacts/stage-3/editorial-earth/`.

One review-page run recorded:

- initialization count: `1` before and after switching A/B/D;
- ready time: `547ms` in local development;
- Beacon count: `9`;
- movement duration: `682ms` for an authored treatment change;
- long tasks: `3` during initial development load;
- approximate Chromium heap: `90MB` after ready and `126MB` after two treatment moves.

These are directional local-development readings, not production benchmarks. Fresh desktop Explore, selected, review, and mobile flows produced no console warnings/errors. One Mapbox-internal `getImage` error appeared once after repeated hot reload/navigation in an older tab and was not reproduced in fresh flows; keep it on the regression watchlist.

The Stage 3.5 repository gates pass on 2026-08-31: Prettier, ESLint, strict TypeScript, 24 Vitest tests across seven files, and the Next.js production build.

The supported in-app browser refused localhost access during the 2026-08-31 Stage 3.5 evidence run under its URL security policy. No alternate browser-control path was used. Therefore no new screenshot or initialization/movement/heap/long-task values are claimed yet; the earlier Stage 3 readings below remain baseline only. The required six captures must be taken from the implemented clean routes before product-owner acceptance.

## Stage 3.75 Mapbox Standard color study

Current official [Standard style configuration](https://docs.mapbox.com/map-styles/reference/standard/) supports `theme: custom` and granular basemap colors for land, water, greenspace, buildings, roads, trunks, motorways, commercial, education, medical, industrial, place labels, and road labels. Standard also exposes detailed 3D and label visibility switches. The [Standard style guide](https://docs.mapbox.com/map-styles/guides/standard-styles/) documents a base64 `theme-data` LUT path in Mapbox GL JS 3.9+; no LUT is needed or implemented in this bounded study.

Three token-backed custom-theme treatments are live at `/design-review/journey-playground?view=map&palette=<id>`:

| Treatment | Camera | Key colors | Assessment |
| --- | --- | --- | --- |
| `bright-journey` | z14.1 / p32 / b−12 | paper land, sky water, grass parks, tomato motorways | **Recommended:** clearest Journey Line continuity and strongest optimistic city read |
| `printed-atlas` | z13.95 / p20 / b0 | mineral land, muted water/green, purple signal | Most dependable flat geography; least expressive |
| `street-playground` | z14.25 / p46 / b−28 | cream land, purple water, pink buildings, tomato roads | Most poster-like; requires the strongest production restraint |

The implementation keeps Standard rather than moving to a custom style. `WorldScene → MapboxSpatialSurface → MapboxAdapter` remains unchanged; treatment colors are applied through the existing basemap config. The Journey review uses ten ranked records from the 26-record verified-only pool and the Route Stop Beacon. The remaining ten audited records cannot enter a real map until their evidence is resolved.

Local Playwright Core with installed Chrome rendered all three treatments as `data-map-status="ready"`. This establishes screenshot readiness, not a production performance benchmark. The Journey capture matrix is stored in `artifacts/stage-3-75/journey-playground/`.

### Stage 3.75 decision status (superseded by D-017/D-018)

1. Bright Pocket is the accepted palette.
2. Its city-context desktop/mobile camera pair is accepted; D-014 remains rejected.
3. Route Stop is the primary authored-Journey Beacon.
4. Local production profiling is complete; sustained mid-range physical-device thermal profiling remains a release gate.

## Stage 3.8 Playful 3D merge

The development-only route is `/design-review/playful-3d`. Query parameters are `treatment=<bright-pocket|printed-pocket|street-pocket>`, `mode=<explore|journey|selected|event|lighting>`, `light=<dawn|day|dusk|night>`, `clean=1`, and `debug=1`. Every state uses one persistent `WorldScene → MapboxSpatialSurface → MapboxAdapter` instance.

| Treatment | Desktop camera | Mobile camera | Basemap hierarchy | Assessment |
| --- | --- | --- | --- | --- |
| `bright-pocket` | z15.1 / p64 / b−28 | z15.45 / p60 / b−26 | cream, blue water, green parks, warm neutral buildings | **Recommended:** strongest brand/route/depth balance |
| `printed-pocket` | z15 / p62 / b−31 | z15.35 / p59 / b−29 | stone/mineral neutrals, pastel water/green, purple signal | strongest geographic restraint |
| `street-pocket` | z15.2 / p66 / b−24 | z15.5 / p63 / b−24 | neutral buildings, restrained poster accents | strongest expressive/event study |

All three explicitly enable Standard `show3dObjects`, `show3dBuildings`, `show3dTrees`, `show3dLandmarks`, and `show3dFacades` at high quality. Standard dawn/day/dusk/night presets supply dynamic light and shadows. Treatment-specific fog softens the horizon and desaturates distance. Terrain remains off.

Seven verified-only discoveries are supplied to the map. The four-stop authored Journey Line uses exact audited coordinates for Lukiškės Prison 2.0 → MO Museum → Užupis Art Incubator → Bernardine Garden. A paper-cased tomato GeoJSON line and numbered HTML Route Stops distinguish journey membership from general recommendations. It is explicitly not turn-by-turn navigation.

Selected MO uses audited Pylimo g. 17 / `25.2774967, 54.6793497`, leaves 45% desktop and 46% mobile as live 3D map context, and displays exact-place media with its license/source. The adapter queries Standard's rendered `buildings` featureset after camera settlement and applies the `select` state only to returned `building-3d` features. The local Chrome run resolved one MO feature. Standard landmark models and coordinates without a rendered match remain Beacon-only; this is a deliberate no-fake limitation.

Three event posters are design-only specimens at verified host coordinates. The poster selection reframes the same map and changes that host to a square event Beacon. No schedule, event, or host relationship is written into seed/product data.

### Required visual evidence

The local Chrome/Playwright evidence matrix is stored in `artifacts/stage-3-8/playful-3d/`:

1. `01-bright-pocket-desktop.png`
2. `02-printed-pocket-desktop.png`
3. `03-street-pocket-desktop.png`
4. `04-recommended-3d-explore-desktop.png`
5. `05-recommended-geographic-journey.png`
6. `06-selected-mo-visible-3d-world.png`
7. `07-event-selected-3d-world.png`
8. `08-mobile-explore-390x844.png`
9. `09-mobile-selected-390x844.png`
10. `10-daylight-dusk-comparison.png`

These remain local development visuals, not a physical-device or production benchmark.

### Stage 3.8 directional runtime evidence

A local installed-Chrome run switched Bright → Printed → Street on the same 1440×900 map. Initialization stayed `1`; initial ready time was `2465ms`; treatment moves were `689ms` and `695ms`; long tasks read `14`, `17`, and `17`. Approximate Chromium heap read `86.7MB`, `186.6MB`, then `98MB`. The middle spike fell without a remount and is treated as garbage-collection/dev-runtime variance, not a palette cost. All treatments use the same 3D object configuration, so no stable treatment-specific performance difference appeared. A separate selected-MO run returned `BUILDING 1` from the Standard featureset query. Fresh 390×844 Explore and selected checks each reported `ready`, one canvas, `scrollWidth 390`, and no application console/page errors.

Repository gates pass after the Stage 3.8 merge: Prettier, ESLint, strict TypeScript, 29 Vitest/Testing Library tests across seven files, and the Next.js 16.3.3 production build. Tests now cover the exact three-treatment camera contract, route/event/visited Beacon precedence, one-map geographic journey layers, and conditional Standard building selection in addition to the earlier lifecycle/fallback coverage.

## Stage 3.9 production Explore evidence

The production route is `/explore`; design-review routes remain unchanged and development-only. Its `WorldScene → MapboxSpatialSurface → MapboxAdapter` client island persists while URL state changes Browse/Journey, lens, daylight/dusk, selection, and list view. Production candidates must be `verified` and have exact-place media, yielding eight current Beacons from the 26 map-eligible records. The ten unresolved records and fictional review events are excluded.

The authored connector uses the exact audited sequence Lukiškės Prison 2.0 → MO Museum → Užupis Art Incubator → Bernardine Garden. MO remains Pylimo g. 17 / `[25.2774967, 54.6793497]`. The line is a direct geographic story connector; there is no directions API, route optimization, travel time, or navigation claim.

Local production-mode Chrome evidence at 1440×960 recorded initial map readiness at 2352ms and eight Beacons. Initialization remained `1`, and the canvas identity stayed unchanged through Journey and lens switches. Selected camera movement settled in 693ms; reduced-motion selection used a 1ms map move. At 390×844 the page retained one canvas, six visible Beacons with a 52×52px minimum visible target, four ordered stops, and `scrollWidth === clientWidth`. The 320px and 1366×768 checks also had no horizontal overflow. These are directional local measurements, not physical-device benchmarks.

The nine-capture matrix is indexed in `artifacts/stage-3-9/explore-propagation/README.md`: desktop Browse, selected MO, Journey, Journey-selected MO, list fallback; mobile Browse, selected MO, Journey; and a daylight/dusk Browse comparison. No application console or page errors appeared. Chrome observed Mapbox-origin empty-tile 404 responses; they did not prevent readiness and remain an external regression watch item.

Stage 3.9 gates pass on 2026-09-01: Prettier, ESLint, strict TypeScript, 36 Vitest/Testing Library tests across eight files, and the Next.js 16.3.3 production build. Direct HTTP checks return `200` for Browse, Journey+dusk, and selected MO production URLs.

## D-003 acceptance and remaining gates

D-003's technical spike criteria are met, and D-017 now accepts Bright Pocket as the production Explore treatment. Real Vilnius hierarchy, persistent lifecycle, geographic markers, attribution, day/dusk, selection padding, fallbacks, exact-place media, and production-route screenshot evidence exist. Local production-mode profiling is complete; it is not a physical-device benchmark. Remaining release gates are:

1. a mid-range physical device completes a sustained interaction and thermal session;
2. the production Mapbox token is origin-restricted for the deployed host;
3. Mapbox-origin empty-tile 404s and the older transient `getImage` report remain unreproduced or receive concrete fixes if user impact appears;
4. a Vilnius content owner signs off the eight currently surfaced records.

If Standard's land-use green or label language remains too generic, a controlled custom Mapbox style is the next bounded experiment; it is not authorized yet.
