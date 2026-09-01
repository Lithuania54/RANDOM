# Pocket World Capture Manifest

Status: captured on 2026-08-31. Local automated capture used temporary `playwright-core` 1.58.2 to drive the already-installed Google Chrome binary. It added no repository dependency, lockfile entry, browser download, or production tooling.

Desktop images use 1440×960; mobile is exactly 390×844. Each capture waited for Mapbox ready state, canvas, fonts, nine marker hosts, and attribution. Clean captures exclude review controls and metrics; no token or browser chrome is visible.

| File                                 | Viewport | Route                                                                                                    |
| ------------------------------------ | -------- | -------------------------------------------------------------------------------------------------------- |
| `01-wide-city-context.png`           | 1440×960 | `/design-review/mapbox?clean=1&scale=city&study=city-overview&light=day&quality=high&terrain=0`          |
| `02-district-context.png`            | 1440×960 | `/design-review/mapbox?clean=1&scale=district&study=district-northwest&light=day&quality=high&terrain=0` |
| `03-local-pocket-world.png`          | 1440×960 | `/design-review/mapbox?clean=1&scale=local&study=local-model&light=day&quality=high&terrain=0`           |
| `04-local-pocket-world-selected.png` | 1440×960 | `/explore?lens=strange&selected=lukiskes-prison-2`                                                       |
| `05-mobile-pocket-world-390x844.png` | 390×844  | `/design-review/mapbox?clean=1&scale=local&light=day&quality=high&terrain=0`                             |
| `06-pocket-world-dusk.png`           | 1440×960 | `/design-review/mapbox?clean=1&scale=local&study=local-model&light=dusk&quality=high&terrain=0`          |

The selected capture uses the existing `strange` lens because Lukiškės Prison 2.0 is not present in the default For You top-nine ranked set; this is an evidence-route correction only. Its authored selection camera, folio, and D-014 world treatment are unchanged.

## Fresh local-development metrics

| Viewport                | Init / ready | Beacons             | Authored move | Long tasks | Heap             |
| ----------------------- | ------------ | ------------------- | ------------- | ---------- | ---------------- |
| Desktop 1440×960        | 1 / 2984ms   | 9 total / 9 enabled | 683ms         | 13 → 14    | 93.4MB → 142.7MB |
| Emulated mobile 390×844 | 1 / 1995ms   | 9 total / 6 enabled | 683ms         | 13 → 13    | 80.2MB → 66.1MB  |

These are local headless Chrome observations, not physical-device results. All six pages reached Mapbox ready state with a canvas, geographic marker hosts, and attribution; local and selected captures visibly show 3D building geometry. Manual review found no development overlay, browser chrome, token, overflow, or fallback capture.

## Capture observations and open review signals

- Chrome reported a generic resource 404 and repeated Mapbox procedural-building tile 404s at zoom 15. The map still rendered to ready state, but the tile requests remain a technical review signal.
- The mobile rule enables six geographic Beacons, but only one marker intersects the 390×844 viewport at the current local camera and ranked coordinates. This screenshot records the current D-014 proposal; no camera, data, or design values were changed to improve the composition.
- D-014 remains proposed and pending product-owner review. Stage 4 was not started.
