# Stage 8 Ranking Evidence

## Capture matrix

1. `01-inspector-cold-start.png` — no taste evidence, real PostGIS pool.
2. `02-inspector-quiet-architecture.png` — signed quiet/architecture profile.
3. `03-inspector-experimental-art.png` — experimental/art-led profile.
4. `04-inspector-outdoor-active.png` — outdoor/active profile and supply limit.
5. `05-inspector-social-food.png` — social/food profile and supply limit.
6. `06-authenticated-explore-profile-a.png` — production Explore after all-A Stage 7 answers.
7. `07-authenticated-explore-profile-b.png` — production Explore after all-B Stage 7 answers.
8. `08-profile-lens-change.png` — same authenticated profile under Strange Lens.
9. `09-mobile-personalized-explore.png` — 390×844 personalized production Explore.

All identities are temporary local test accounts and are removed after capture. Inspector profiles are deterministic fixtures, not public users. Captures contain no raw private preference vector for a real person.

## Runtime evidence

The six required Stage 8 flows use installed local Chrome and local Supabase. They prove deterministic anonymous cold start, persisted-profile A, persisted-profile B, Lens reranking with one Mapbox initialization, answer revision, and preference-read fallback. The authenticated flow also confirms versioned impression/open rows. Repository and database gates are recorded in the Stage 8 final report and `docs/RECOMMENDATION_ENGINE.md`.

Twenty warm local review requests over the 26-row corpus measured 49.77 ms median / 68.91 ms p95 candidate retrieval, 0.13 / 0.18 ms feature calculation, 0.06 / 0.14 ms rerank, and 49.94 / 69.11 ms total. These are development small-corpus readings, not a scale or deployed-performance claim.
