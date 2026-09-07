# Stage 11 Evidence

Captured 2026-09-07 against local Supabase and local Chrome. This evidence supports the
Stage 11 handoff; it is not deployed-device or production-scale certification.

## Gate summary

- `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, and `pnpm build`: pass.
- `pnpm test`: 24 files, 124 tests passed.
- `pnpm db:test`: 9 files, 221 pgTAP assertions passed.
- DB lint, generated types, generated seed, fixture parity, and clean shadow diff: pass.
- Auth, onboarding, ranking, Saved, Community, and Stage 11 real-session scripts: pass.
- Stage 4–11 development browser suites: 32 tests passed.
- Stage 9–11 production browser suites: 3 tests passed.

The first Stage 6 recovery run passed the product flow but hit a test-cleanup race when late
Explore impression writes followed deletion. Its complete immediate rerun passed 6/6; no app
or schema failure was found.

## Screenshots

1. `screenshots/01-private-collection-reordered-desktop.png`
2. `screenshots/02-public-member-collection-anonymous.png`
3. `screenshots/03-public-editorial-collection.png`
4. `screenshots/04-collection-manager-mobile-320.png`
5. `screenshots/05-authored-route-focused-stop.png`
6. `screenshots/06-explore-journey-one-map.png`
7. `screenshots/07-verified-event-detail.png`
8. `screenshots/08-route-selected-mobile-390.png`
9. `screenshots/09-event-mobile-320.png`
10. `screenshots/10-development-collection-states.png`

The final authored-route capture waits for `[data-map-status="ready"]`; it contains the real
Mapbox scene rather than the loading overlay. `agent-browser` was unavailable on this host,
so the repository's Playwright/Chrome harness captured and verified the browser evidence.

## Local read measurements

`performance.json` records 20 real caller-session samples for each batched read shape:

| Read                              |   Median |      p95 |
| --------------------------------- | -------: | -------: |
| Collection RPC with ordered items | 14.27 ms | 18.47 ms |
| Route RPC with ordered stops      | 14.48 ms | 22.64 ms |
| RLS-scoped event select           | 14.06 ms | 19.80 ms |

These timings describe the small local seeded corpus, not network latency, Web Vitals, or
deployment-scale behavior.
