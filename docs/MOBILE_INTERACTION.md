# Stage 4 Mobile Interaction

## Interaction architecture

`activeDiscoveryId` is the single preview source for the ranked rail, active Beacon, and small Mapbox camera reframe. `selectedId` only means that the detail sheet is open. This keeps a rail swipe from creating a second selected-place state.

## Zones and conflicts

| Zone | Native action | Product response |
| --- | --- | --- |
| Map | pan and pinch | Mapbox owns the gesture. |
| Ranked rail | horizontal swipe / snap | Updates the active preview after a frame boundary. |
| Sheet handle | vertical pointer drag | Settles Peek, Partial, or Full on release. |
| Full sheet content | vertical scroll | Reads the selected place without moving the map. |
| Controls | click, tap, keyboard | Runs the same semantic operation as its gesture. |

The drag threshold is 56px or 0.42px/ms. During a drag, only `--mobile-sheet-drag-offset` changes; React state and browser history update after release. The 44px handle captures the pointer on its own button so it does not steal Close or keyboard interaction.

## Sheet, camera, and history

- **Peek:** place identity and the world remain prominent.
- **Partial:** image, match reasons, and actions are immediately available.
- **Full:** factual detail scrolls within the sheet.

Rail changes call a 420ms center-only preview reframe (0ms with reduced motion). Detail selection keeps the existing padded camera; closing restores it. The same adapter and canvas survive Browse, rail preview, selection, Journey, next stop, and return to Browse.

The URL carries lens, selected place, view, mode, and light. Native history carries only sheet state, so Back follows full → partial → prior selection or Browse. Journey `Found` marks and saves are local to the visit and are never written to the URL.

## Verification boundary

The local Chrome E2E suite covers rail/sheet/Back and Journey/found continuity. Captures cover 390×844 Browse, rail change, all sheet states, next recommendation, Journey overview/selection/found, 320×844, and 844×390 landscape. This is browser evidence, not physical-device performance or thermal profiling.

## Stage 9 follow-up

Save is now an authenticated durable account operation, superseding the local-save
sentence above; Journey Found remains visit-local. One Save action remains reachable
in Peek, Partial and Full at 390×844, 320×720 and 844×390, with at least 44×44 bounds,
semantic pressed/busy state, rollback/retry and a Peek screen-reader status.

Explore still owns query state and sheet history. An explicit canonical permalink adds
one history entry containing the prior Explore URL and Full sheet state, without
replacing the map. Sheet changes inside this entry replace its depth; Back restores
the original Explore entry. Hard canonical loads are standalone factual pages, not
an assumption that an invisible Explore page exists. See `SAVED_PLACES.md` for ownership
and `artifacts/stage-9/screenshots/10-*`, `11-*`, `12-*` for browser evidence.
