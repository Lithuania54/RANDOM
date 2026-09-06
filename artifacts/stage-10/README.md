# Stage 10 Evidence

Captured 2026-09-06 from local Chrome, local Supabase and the repository's development or
fresh production server as labelled. Test accounts and public community rows are removed
after each flow; private immutable audit rows retain test-scoped history by design.

## Community compositions

`screenshots/01`–`10` show the completed new-place/map flow, moderator proposal detail,
challenge evidence, structured correction, published low-sample context, private report
history, 390 px and 320 px contribution, 320 px review, and development-only state review.
All were visually inspected after recapture. Map content is real Mapbox Standard; community
content uses isolated test identities and is not canonical seed data.

## Machine evidence

- `community-detail-timings.json`: five local development browser round trips.
- `production-routes.json`: public 200s; development, invalid-target and ordinary-member
  moderator 404s; authenticated contribution; zero-map detail; no page errors.
- `regressions/stage-6`, `stage-7`, `stage-8`: earlier auth/onboarding/ranking captures.
- `regressions/stage-9`: development saved/detail/mobile captures and timings.
- `regressions/stage-9-production`: production route, save and timing evidence.

Test runner traces/results are intentionally ignored. These checks do not certify deployed
abuse controls, moderator operations, physical devices, assistive technology or production
Web Vitals. See `docs/STAGE_10_REPORT.md` for the complete gate matrix and handoff.
