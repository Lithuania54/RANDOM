# Design Redesign Phase 2T

## Status and Scope

Phase 2T is implemented only under `/design-review/v2` and remains unapproved pending product-owner review. Production routes, canonical discovery data, Stage 12 contracts, and the Phase 2S evidence remain unchanged. This work does not authorize production propagation, Phase 3, or Phase 4.

## 1. Corpus Size

The review corpus contains exactly 100 Vilnius places: 97 reproducibly researched Wikidata identities plus three previously audited canonical records.

## 2. Exact-Place Media

All 100 browseable places have a distinct photograph of the named place. No Field Record fallback appears in Home, Explore, Search, Places, or place detail.

## 3. Provenance Audit

Every record includes linked identity evidence, an image source, license, credit, verification date, local asset, and unique image bytes. Run `pnpm audit:phase2t` to repeat the audit.

## 4. Coverage Mix

The corpus includes 27 architecture, 23 culture, 16 nature, 12 art, 10 walk, 7 history, 3 viewpoint, and 2 food records. Twenty-one short activity labels describe what a visitor can do.

## 5. Map Treatment Decision

Phase 2T removes the Phase 2S monochrome/alternative comparison. The sole review treatment uses coloured Mapbox Standard styling with a restrained hierarchy that keeps the city legible.

## 6. Camera Contract

Explore starts at zoom 13.3 with pitch 0 and bearing 0. Selection preserves the flat orientation instead of introducing a cinematic camera move.

## 7. Explore Rendering Model

All 100 records render in one GeoJSON context layer with an invisible interaction layer. Nine ranked recommendations use stronger, minimal DOM diamond marks. Context points use no photo markers, pills, rings, or dense DOM overlays.

## 8. Attribution

The supported Mapbox logo and Mapbox/OpenStreetMap attribution control remain visible and interactive, following [Mapbox attribution guidance](https://docs.mapbox.com/help/getting-started/attribution/).

## 9. Contribution Location Flow

The Location chapter provides a real map with pan, zoom, click/tap placement, draggable selection, coordinate display, change, centre-point fallback, Back, and Continue controls. Mobile uses a near-fullscreen map with sticky context and confirmation actions.

## 10. Building Selection

The picker queries Mapbox Standard building features when exposed and records the selected building identity. When no building is available, it explicitly falls back to a point without inventing an address.

## 11. Places Index

Places is a 100-record living index. Desktop supports focus, hover, wheel, arrow, previous/next, and click-through; mobile uses native vertical browsing with lazy media.

## 12. Copy and Claim Review

Prototype disclaimers, fake delay language, invented social proof, fake metrics, and “nothing is saved” copy are absent. Contribution ends at an editorial-review readiness state and does not imply submission.

## 13. Responsive Verification

The browser matrix covers 1440×900, 1280×800, 1024×768, 768×1024, 430×932, 390×844, 375×812, and 320×700. It checks overflow, readable long names, mobile control separation, and single rendering across Suspense boundaries.

## 14. Home Review

Home retains the world-to-discovery aperture with five exact-place images, active place/activity context, a traceable match reason, and an “Another place” interaction.

## 15. Browser Performance Observation

The final local observations measured one map initialization at both sampled sizes. Desktop reached map-ready in 1,768 ms with 325 DOM nodes and three long tasks; 390×844 reached it in 1,094 ms with 325 nodes and two long tasks. Cross-origin transfer figures are lower-bound observations, not a production benchmark.

## 16. Ranking and Marker Counts

All eight lenses receive 100 candidates and 100 eligible records and return nine results. The final audit measured 800 local ranking runs at 0.061 ms median and 0.143 ms p95. Explore retains 100 context features while showing nine recommendation hosts.

## 17. Remaining Content Gaps

Coverage is strongest in central Vilnius architecture and culture. Coffee, bars, restaurants, shops, nightlife, sport, and outer neighbourhoods remain thin. Wikimedia/Wikidata review sources are not a substitute for production-ready hours, accessibility, current status, editorial verification, or first-party provenance.

## 18. Evidence Inventory

`artifacts/design-redesign-phase-2t/` contains Home, loading, Explore, dense-context, selection, Ways, Places, Search, Collection, Contribution, Location, reduced-motion, navigation, and content-audit captures. Required desktop/mobile states and all eight viewport sizes are represented.

## 19. Verification Gates

The final handoff requires Prettier, ESLint, strict TypeScript, Vitest, the content audit, the production build, and the Phase 2T Playwright matrix. Production mode must return 404 for `/design-review/v2` while the real `/explore` route remains available.

## Approval Gate

The product owner must explicitly accept or reject the 100-place content floor, flat coloured Explore map, recommendation/context hierarchy, living Places index, exact-photo treatment, and Location picker. Stop here until that review; do not begin Phase 3 or Phase 4.
