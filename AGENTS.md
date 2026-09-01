# Repository Guidelines

## Product Intent

This is a Vilnius-first product, not universal map search. Preserve **world → discovery → why it matches → community context → utilities**. Stages 2–4 establish the application shell and spatial experience; Stage 5 adds local Supabase/PostGIS while fixtures remain the default discovery repository; Stage 6 adds cookie-based Supabase identity without gating anonymous Explore.

Before product or architecture work, read every file in `docs/`. Record changes in the relevant document and `docs/DECISIONS.md`; do not silently replace earlier evidence.

## Project Structure

Routes live in `src/app/`, domain code in `src/features/`, semantic tokens in `src/styles/`, and Vilnius fixtures in `src/data/seed/`. Auth clients stay in `src/lib/supabase/`; product auth behavior stays in `src/features/auth/`. Tests are split between `tests/unit/`, `tests/integration/`, and `tests/e2e/`. Keep Stage 1 evidence isolated in `design-lab/` and durable context in `docs/`. Create later-stage folders only when used.

## Development Commands

Use Corepack and the committed pnpm lockfile.

- `pnpm dev` runs the local app at `http://localhost:3000`.
- `pnpm lint` checks Next.js, React, TypeScript, and accessibility rules.
- `pnpm typecheck` runs strict TypeScript without emitting files.
- `pnpm test` runs Vitest and Testing Library coverage.
- `pnpm test:auth:integration` proves authenticated RLS against local Supabase.
- `pnpm test:e2e:auth` runs confirmation, recovery, session, and route Chrome flows.
- `pnpm build` creates the production build.

## Code, Tests, and Contributions

Use strict TypeScript, two-space indentation, descriptive names, small modules, semantic HTML, visible focus, and Prettier/ESLint. Components use PascalCase; functions, files, and route parameters use descriptive lowercase or kebab-case names. Test behavior changes and keep mock ranking reasons traceable to validated inputs.

Write imperative commits, for example `Add Quiet lens interaction tests`. Pull requests should stay stage-focused, explain verification, link decisions/issues, include desktop/mobile evidence, and call out accessibility, performance, migrations, or configuration effects.

## Product and Security Guardrails

Keep Explore world-dominant with roughly 5–15 ranked Beacons, a one-handed mobile system, a semantic list, reduced-motion behavior, and explicit community provenance. Never invent users, ratings, metrics, sources, testimonials, or AI claims. Keep credentials out of the client and repository; ordinary requests use the publishable key plus caller session, never service role. Do not add ML, embeddings, pgvector, microservices, Spline, OAuth, or broad animation/state libraries before their documented stage and measured need.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
