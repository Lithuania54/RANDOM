# RANDOM

A Vilnius discovery web app for finding somewhere worth going based on your taste, mood, location, and available time. The latest visual direction is called **Near / Elsewhere**.

## What it does

- Explore places on an interactive Mapbox map or through an accessible list.
- Switch discovery lenses and see ranked recommendations with reasons for each match.
- Calibrate your taste, save places, and organize personal collections.
- Browse place details, curated routes, and events.
- Propose places, corrections, reviews, and reports through authenticated community and moderation flows.

Built with **Next.js 16, React 19, TypeScript, Mapbox GL JS, and Supabase/PostgreSQL with PostGIS**. Discovery uses local fixtures by default; Supabase provides authentication and persistent features when configured.

## Pictures

These captures show the latest development-only design review at `/design-review/v2`, including its 100-place Vilnius corpus. The main application lives at `/explore`; the review pages are disabled in production.

![Near / Elsewhere home with a featured Vilnius place](artifacts/design-redesign-phase-2t/home-1440x900.png)

![Desktop Explore map with ranked Vilnius discoveries](artifacts/design-redesign-phase-2t/explore-1440x900.png)

<img src="artifacts/design-redesign-phase-2t/explore-selected-390x844.png" alt="Mobile Explore with a selected theatre and place preview" width="300">

## Run locally

Requires **Node.js 22+** and **pnpm 10.34.5** through Corepack.

```sh
corepack enable
corepack pnpm install --frozen-lockfile
cp .env.example .env.local
corepack pnpm dev
```

On PowerShell, use `Copy-Item .env.example .env.local` for the copy step. Add your Mapbox public token to `.env.local` for the live map. Open `http://localhost:3000/explore`, or `/design-review/v2` to view the pictured design.

Authentication and persistent features need Supabase configuration. For the local stack, start Docker, run `pnpm db:start` and `pnpm db:reset`, then follow [Supabase setup](docs/SUPABASE_FOUNDATION.md) and [authentication setup](docs/AUTHENTICATION.md). Resetting the database clears its local data.

## Checks and project notes

Run `pnpm lint`, `pnpm typecheck`, `pnpm test`, and `pnpm build`. Browser tests and database checks are also included in `package.json`.

See [the product brief](docs/PRODUCT_BRIEF.md), [architecture](docs/ARCHITECTURE.md), [latest design review](docs/DESIGN_REDESIGN_PHASE_2T.md), and [release readiness](docs/RELEASE_READINESS.md). This is a development project with outstanding launch gates. Photo credits and license metadata remain with the source data; font licenses are included under `src/assets/fonts/`.
