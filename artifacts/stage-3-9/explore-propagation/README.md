# Stage 3.9 Explore propagation evidence

These captures show the accepted Bright Pocket treatment on the real local-production `/explore` route. Desktop sources use 1440×960; mobile sources use 390×844. Capture 09 compares two 1440×960 sources at 50%. This is local production evidence, not a physical-device benchmark.

1. `01-desktop-browse-1440x960.png` — Browse, eight verified exact-media Beacons.
2. `02-desktop-selected-mo-1440x960.png` — selected MO with live world context.
3. `03-desktop-journey-1440x960.png` — authored four-stop Journey.
4. `04-desktop-journey-selected-mo-1440x960.png` — selected MO in Journey.
5. `05-desktop-list-fallback-1440x960.png` — semantic non-map fallback.
6. `06-mobile-browse-390x844.png` — one-handed Browse composition.
7. `07-mobile-selected-mo-390x844.png` — mobile selection with map retained.
8. `08-mobile-journey-390x844.png` — mobile ordered Journey.
9. `09-daylight-dusk-browse-comparison.png` — URL-driven lighting comparison.

Local production QA recorded map readiness at 2352ms, eight desktop Beacons, one initialization, stable canvas identity through mode/lens changes, and a 693ms selected move. At 390×844, one canvas, six visible 52×52px-minimum Beacons, four ordered stops, and no horizontal overflow were observed. A 320px selection check, 1366×768 layout check, and reduced-motion selection also passed. No application console/page errors appeared; Mapbox-origin empty-tile 404 responses remain an external watch item.
