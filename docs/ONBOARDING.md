# Taste Onboarding and Explorer Identity

## Objective and boundary

Stage 7 learns how an authenticated person usually likes to experience Vilnius through concrete trade-offs. Anonymous Explore remains open. At Stage 7 completion the output was private evidence only; Stage 8 now consumes that frozen evidence through `vilnius-rank-v1` without changing the onboarding definition or adding saves/community behavior.

Current definition: `vilnius-taste-v1` · 10 skippable comparisons · expected completion time 60–120 seconds. The data-driven definition is in `src/features/onboarding/onboarding-definition.ts`.

## Trait audit

Coverage counts use the 26 published, verified seed places. Place traits are currently one-sided binary presence; signed user preferences make the listed dimensions bipolar only where the question asks a true trade-off.

| Trait | Meaning | Coverage | Onboarding use | Shape / evidence decision |
| --- | --- | ---: | --- | --- |
| historic | Material historical context | 15 | Primary | Bipolar in two comparisons; strong coverage |
| outdoor | Primarily experienced outside | 14 | Primary | Direct bipolar spectrum; strong coverage |
| quiet | Comparatively calm | 12 | Primary | Repeated bipolar evidence; strong coverage |
| architectural | Architecture leads the experience | 11 | Primary | Repeated priority evidence; strong coverage |
| unexpected | Less-obvious discovery context | 10 | Primary | Repeated bipolar evidence; strong coverage |
| art-led | Art/practice leads the experience | 8 | Primary/supporting | One-sided evidence within real trade-offs |
| active | Meaningful physical activity | 5 | Primary/supporting | Direct pace spectrum; adequate coverage |
| atmospheric | Distinctive mood/sense of place | 4 | Supporting | Asked only against architecture/history |
| local | Locally specific Vilnius context | 4 | Supporting | Never asked as an abstract “authenticity” claim |
| social | Shared/social activity | 4 | Primary/supporting | Repeated against quieter space |
| experimental | Exploratory culture | 2 | Supporting | Low weight; never a dedicated profile axis |
| food-led | Food leads the experience | 2 | Supporting | Low weight inside market/social evidence |
| night-friendly | Evidenced evening context | 1 | Not calibrated | Insufficient coverage for a durable question |

## Complete content review table

Effects are `value delta / confidence contribution`. “A/B” identifies direction, not a correct answer. Images reuse the repository’s documented Wikimedia/CC assets with visible credit and license.

| ID · type | User-facing copy | Option A | Option B / middle | Media | Effects | Rationale | Required? |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `side-street-or-landmark` · visual | “Which discovery would pull you in first?” | Place behind the side street | Landmark worth knowing | Užupis Incubator / MO Museum | A unexpected `+.42/.18`, local `+.22/.10`, experimental `+.14/.06`; B unexpected `-.30/.15`, architectural `+.34/.15`, art-led `+.18/.08` | Less-obvious appetite versus an established city anchor | No; skippable |
| `garden-or-market` · visual | “Where would you rather lose track of time?” | Path beside the water | Market full of small decisions | Bernardine Garden / Halės Market | A quiet `+.42/.18`, outdoor `+.28/.12`, social `-.20/.09`; B quiet `-.34/.16`, social `+.38/.17`, food-led `+.20/.08` | Calm open-air attention versus shared energy | No; skippable |
| `old-walls-or-new-lines` · visual | “Which building would you walk toward?” | Walls carrying a difficult past | Precise contemporary space | Lukiškės Prison / National Gallery | A historic `+.40/.17`, atmospheric `+.28/.12`, architectural `+.14/.06`; B art-led `+.38/.16`, architectural `+.30/.13`, historic `-.14/.06` | Material history/mood versus current art context | No; skippable |
| `curated-or-unfolding` · visual | “How would you rather meet the city’s art?” | Carefully edited museum | Work spilling into surroundings | MO Museum / Užupis Incubator | A art-led `+.36/.16`, architectural `+.18/.08`, unexpected `-.14/.06`; B unexpected `+.36/.16`, local `+.20/.09`, experimental `+.18/.07` | Curated structure versus self-directed wandering | No; skippable |
| `nearby-or-detour` · context | “One excellent place is close. Another sounds stranger.” | Stay nearby and go deeper | Make the detour | None | A unexpected `-.22/.11`, quiet `+.12/.05`; B unexpected `+.42/.18`, active `+.14/.06` | Durable novelty/detour appetite, not today’s mood | No; skippable |
| `slow-hour-or-shared-energy` · context | “Your first free hour tends to become…” | Slow place with room to notice | Place already gathering energy | None | A quiet `+.40/.18`, social `-.20/.09`, atmospheric `+.14/.06`; B social `+.40/.18`, active `+.18/.08`, quiet `-.30/.14` | Repeats quiet/social evidence in another context | No; skippable |
| `inside-or-outside` · spectrum | “Where does a good city day usually unfold?” | Mostly inside | Middle: useful mix; B mostly outside | None | A outdoor `-.42/.18`; middle outdoor `0/.08`; B outdoor `+.42/.18` | Directly calibrates the well-covered outdoor axis | No; skippable |
| `pause-or-keep-moving` · spectrum | “When exploring, what pace feels natural?” | Pause and look closely | Middle: change pace; B keep moving | None | A active `-.36/.16`, quiet `+.16/.07`; middle active `0/.08`, quiet `0/.05`; B active `+.40/.18`, outdoor `+.12/.05` | Physical exploration appetite without a fitness label | No; skippable |
| `form-or-atmosphere` · priority | “What makes a place stay with you?” | The way it was built | The feeling of being there | None | A architectural `+.42/.18`, atmospheric `-.12/.05`; B atmospheric `+.40/.17`, architectural `-.12/.05` | Formal sensitivity versus broader atmosphere | No; skippable |
| `history-or-experiment` · context | “Two doors are open. Which story do you follow?” | Story written into the place | Experiment still taking shape | None | A historic `+.40/.18`, experimental `-.14/.06`; B experimental `+.30/.12`, art-led `+.22/.10`, historic `-.16/.07` | Bounded history/current-experiment signal | No; skippable |

## Storage, recomputation, and concurrency

`profile_settings` now stores `not_started`, `in_progress`, `completed`, or `skipped`, the definition version, next question, monotonic revision, and completion time. `onboarding_answers` stores one current answer per user/version/question. `onboarding_events` retains private append-only operation history with question version, previous/current answer, revision, timestamp, and a unique operation ID.

`save_onboarding_answer` locks the owner’s settings row, rejects stale revisions, upserts the current answer, replaces only `source = 'onboarding'` preferences, appends history, and advances progress in one transaction. The same operation ID returns the original revision without another write. Direct answer/history writes are not granted to clients; all three security-definer functions use `search_path = ''`, schema-qualified objects, `auth.uid()`, and authenticated-only execution.

The pure TypeScript derivation starts from the complete current answer set. Deltas sum and clamp to `[-1, 1]`. Confidence sums weak per-answer evidence and is multiplied by `0.55 + 0.45 × consistency`, then capped at `0.9`. Opposing evidence therefore softens confidence; it is not treated as an error. Skips add no trait row. A selected spectrum middle may produce a low-confidence zero because it is explicit evidence, unlike a skip.

## Resume, revision, reset, and failure behavior

Every answer persists immediately. Resume selects the first unanswered question. Back revisits saved answers; changing one triggers full deterministic recomputation. Whole-flow skip preserves partial answers and their honest evidence for later resume. Account route `/account/taste` supports revising every comparison and a two-step reset. Reset deletes current onboarding answers and onboarding-derived preferences only; it preserves history and future manual/behavior evidence.

Invalid question IDs, answer keys, and retired versions are rejected before write. Lost sessions, failed writes, network uncertainty, and stale tabs receive distinct retry guidance. Network retry reuses the operation ID. Route error boundaries preserve a path back to Explore.

## Explorer identity and visual system

Identity candidates are Quiet City Reader, Open-Air Wanderer, Side-Street Seeker, Cultural Roamer, Shared-Table Explorer, Atmosphere Collector, and the insufficient-evidence result Still Taking Shape. Selection uses only positive, confidence-weighted current evidence. Explanation text names the strongest actual signals; supported tensions surface separately.

Explorer DNA is an HTML/CSS/SVG journey-thread composition with 3–5 labeled signals. It exposes no percentages, raw weights, radar chart, psychological class, Spline, or ranking claim. Bright Pocket paper, sky, tomato, restrained violet, licensed photography, and editorial typography carry the Stage 7 visual language.

## Privacy, accessibility, mobile, and evidence

Answers, event history, settings, and preference vectors are owner-only. Anonymous users cannot select them; another authenticated user sees zero rows. No vector is written to analytics. Native buttons provide Tab/Enter/Space access, Back is explicit, focus is visible, progress is textual, and reduced motion removes transitions. At 390×844 and 320px, choices stack without horizontal overflow or swipe.

Verification includes 14 focused onboarding/identity unit tests, 114 pgTAP assertions across all database stages, real User A/User B/anonymous sessions, five Stage 7 Chrome flows, and nine reviewed captures under `artifacts/stage-7/onboarding/`. Repository-wide Prettier, ESLint, strict TypeScript, all 77 Vitest/Testing Library tests, database/type/seed drift checks, Stage 4 and Stage 6 regressions, and the production build pass.

## Stage 8 handoff

Stage 8 consumes current signed preferences as explicit evidence and owns candidate scoring, context fit, distance, confidence adjustment, diversity, ranking versions, and instrumentation. It accepts only `source = 'onboarding'` rows whose `rule_version` is the frozen `vilnius-taste-v1`; behavioral preference rows remain outside taste match. Real-session tests prove current answers recompute that persisted projection, different answer sets change the ranked field, and User B cannot read or rank from User A's vector. Calibration findings are recorded in `RANKING_EVALUATION.md`; no Stage 7 deltas or confidences were silently changed.
