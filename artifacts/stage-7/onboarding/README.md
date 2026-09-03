# Stage 7 — Taste Onboarding Evidence

These captures document the authenticated `vilnius-taste-v1` calibration and the development-only review route in local Chrome.

| Capture                            | Evidence                                                      |
| ---------------------------------- | ------------------------------------------------------------- |
| `01-desktop-intro.png`             | Desktop entry and optional-flow framing                       |
| `02-desktop-visual-tradeoff.png`   | Comparative visual question with rights attribution           |
| `03-desktop-selected-choice.png`   | Selected state with checkmark, border, and non-color feedback |
| `04-desktop-explorer-identity.png` | Evidence-based identity and Explorer DNA                      |
| `05-mobile-intro.png`              | 390×844 entry composition                                     |
| `06-mobile-comparison.png`         | One-handed stacked mobile choices                             |
| `07-mobile-result.png`             | Mobile identity, revise, reset, and DNA entry                 |
| `08-resume-state.png`              | Resume at the first unanswered question                       |
| `09-account-taste-revision.png`    | Authenticated revision of saved choices                       |

Visual review confirmed decoded exact-place media, visible progress and focus semantics, no horizontal overflow at 390px or 320px, and a reduced-motion state without transitions. The selected specimen does not rely on color alone.

Validation passed on Node.js 24.20.0 with Next.js 16.3.3: Prettier, ESLint, strict TypeScript, 77 Vitest/Testing Library tests, 114 pgTAP assertions, schema lint, generated-type/seed drift, 26-record database parity, real auth and onboarding sessions, 2 Stage 4 Explore flows, 6 Stage 6 auth flows, 5 Stage 7 onboarding flows, and the production build. The revision path also passed three consecutive focused stress repeats after redundant Server Action path revalidation was removed.

This is local installed-Chrome evidence, not physical-device thermal, GPU, assistive-technology, or deployed email/provider evidence. Stage 7 does not claim that these preferences improve ranking; Stage 8 owns that evaluation.
