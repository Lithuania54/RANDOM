# Stage 9 reverification — 2026-09-05

Fresh local evidence for the Stage 9 commit. Original September 4 captures and earlier
stage artifacts are preserved. Product architecture and the full 26-item handoff live in
`docs/SAVED_PLACES.md` and `docs/STAGE_9_REPORT.md`.

## Gates

| Check                                                | Result                                   |
| ---------------------------------------------------- | ---------------------------------------- |
| Formatting / ESLint / strict TypeScript              | Pass                                     |
| Application tests, including ranking invariants      | 102 tests / 19 files pass                |
| pgTAP and RLS                                        | 142 assertions / 7 files pass            |
| Database lint, generated types, seed, fixture parity | Pass; 26 canonical records               |
| Shadow migration replay                              | No schema drift                          |
| Real authenticated integrations                      | Auth, onboarding, ranking and saves pass |
| Stage 4 / 6 / 7 / 8 Chrome regressions               | 2 / 6 / 5 / 7 pass                       |
| Stage 9 Chrome flows                                 | 8 pass                                   |
| Fresh production build and real-route browser flow   | Pass; 1 production test                  |

Browser checks use installed Chrome with SwiftShader and the preserved local Supabase
stack. `production-routes.json` records real public 200s, invalid/review 404s, private
account access, durable Save/Unsave, one-map detail/Back continuity, no direct-detail
Mapbox, 320px layout and zero browser page errors. Tests also assert private/no-store
headers and keyboard/touch state. Stage 9 adds Forward and mobile Full-sheet restoration
checks; this is 29 passing browser tests overall.

## Findings and limits

- Three independent Terra audits examined authorization, routing/media and ranking/evidence.
  An inherited profile UPDATE grant allowed self-promotion. Migration `20260905001000`
  restricts edits to display name/avatar; six pgTAP checks and real-session assertions
  verify denied promotion/creation and permitted owner renaming. No community features.
- The first Stage 8 rerun passed 6/7: a test helper raced with the final question unmount.
  Trace inspection found HTTP 200, completed profile and all ten revised answers. A single
  DOM-snapshot read fixes synchronization; the complete suite then passed 7/7. No ranking
  or onboarding product change was needed.
- Production logged a closed destination stream during navigation; development also
  logged aborted requests during rapid navigation and deliberate failure injection.
  Persistence and route checks pass, with zero production browser page errors. Server
  logs are not claimed warning-free. Existing Node/terminal warnings remain disclosed.
- Twenty warm production samples: final-set saved read **8.205 ms median / 11.84 ms p95**;
  whole Explore HTML **75.64 / 85.78 ms**. See `saved-read-performance-production.json`.
  This does not isolate every added batch or measure hydration, LCP or Mapbox readiness.
- Supply remains **8 → 26 eligible**, with eight exact photos, zero contextual photos,
  eighteen approved no-photo layouts and no blocked records. See `supply-evaluation.json`.
  The allowlist is not automatic approval for future content; food/night breadth is thin.
- No hosted load, physical-device, thermal or full screen-reader certification is claimed.
  Current detail access remains bounded to the documented small corpus.

## Inspected visual evidence

Actual application captures in `screenshots/` were visually reviewed by the primary agent:

- `01–03`: unsaved/saved desktop, map continuity and Journey.
- `04–05`: populated and empty Saved account.
- `06–09`: auth boundary/return, exact direct detail and honest no-photo detail.
- `10–12`: mobile Save and Full/Peek states at 390, 320 and 844px landscape.
- `13`: failed Save rollback and retry.
- `14-*`: five diagnostic ranking profiles with 26 eligible candidates.
- `15–16`: explicit media/state specimens and signup return prompt.
- `17`: production no-photo detail at 320px, without horizontal overflow.

The compositions preserve the accepted map/editorial hierarchy, reachable Save action,
rights labels and explicit no-photo treatment. This is local engineering visual review,
not a substitute for product-owner acceptance. Earlier-stage rerun captures are under
`regressions/`; reproduction commands and evidence-root selection are in `SAVED_PLACES.md`.
