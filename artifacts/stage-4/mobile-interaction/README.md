# Stage 4 mobile interaction evidence

Local Chrome captures of the real token-backed `http://localhost:3000/explore` route. They are browser evidence, not physical-device FPS, memory, thermal, or deployed-token evidence.

1. `01-mobile-browse-390x844.png` — world-dominant Browse and active first recommendation.
2. `02-mobile-rail-changed-390x844.png` — snapped rail preview and matching focused Beacon.
3. `03-mobile-selected-peek-390x844.png` — Peek sheet.
4. `04-mobile-selected-partial-390x844.png` — Partial sheet.
5. `05-mobile-selected-full-390x844.png` — Full sheet.
6. `06-mobile-next-recommendation-390x844.png` — next ranked preview after returning to the rail.
7. `07-mobile-journey-overview-390x844.png` — authored Journey Line and ordered stops.
8. `08-mobile-journey-selected-390x844.png` — selected Journey stop.
9. `09-mobile-journey-found-390x844.png` — local Found state with onward action.
10. `10-mobile-browse-320x844.png` — narrow mobile Browse with scroll-contained lens control.
11. `11-mobile-landscape-browse-844x390.png` — phone-landscape mobile layers.

Use `pnpm capture:stage4` to regenerate the evidence with local Chrome. Use `pnpm test:e2e` for the repeatable mobile rail/sheet/history and Journey/found checks.

Verification recorded 2026-09-01: `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test` (43 tests), `pnpm test:e2e` (2 local-Chrome tests), and `pnpm build` pass. A temporary `next start` server returned HTTP 200 for `/explore` and was then stopped.
