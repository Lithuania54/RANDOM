# Design Redesign Phase 2S

## Status and Scope

Phase 2S is implemented only under `/design-review/v2` and is ready for product-owner review. It does not authorize production propagation or Phase 3. Stage 12 behavior, production URLs, fixture provenance, ranking contracts, auth, Saved, moderation, and the persistent Mapbox lifecycle remain unchanged.

## Reference Translation

The implementation follows direct browser inspection of the supplied references. DB Union informed the retained Home word/image aperture; HuyML informed a continuous line of verified photographs and Field Records during actual map readiness; Jesper Landberg’s Full Index informed the centered, active Places field and spatial wheel progression; Mecha informed the shortened sticky contribution story; AREA informed restrained refinement of the existing collection folder. These are adaptations to Vilnius discovery, not replicas.

## Implemented System

- Global navigation now separates six primary destinations, Search, and a simple Menu. Discovery taxonomy stays inside progressively disclosed Ways.
- Loading is driven by the real `data-map-status`. It has no artificial delay, exits on readiness or fallback, and becomes a static record strip with reduced motion.
- Places exposes exactly 26 approved verified records. Desktop supports hover/focus preview, click-through, wheel progression, arrow keys, and explicit previous/next controls. Mobile uses a native vertical sequence with lazy media.
- Explore renders 9 ranked recommendations within 26 city-context markers. The bottom ribbon is removed, selection is lighter, and Ways opens with lenses before optional categories, traits, and the editorial edition.
- Search, contribution, collection, and place-detail utility text use the Phase 2S readable-size floor.

## Map Decision

| Candidate | Treatment | Result |
| --- | --- | --- |
| A | Low-noise monochrome editorial city context | **Selected**: clearest hierarchy and orientation |
| B | Printed Pocket, pitched spatial atmosphere | Retained only at `?compare=1` for review evidence |

Both candidates update one existing map instance. Candidate A is the default and recorded winner; switching treatments does not remount Mapbox.

## Evidence and Verification

Evidence is in `artifacts/design-redesign-phase-2s/`, including loading desktop/mobile/reduced-motion, Places default/active/mobile, map A/B, navigation/search, Home, contribution, and collection states. The Phase 2S Playwright suite covers 1440, 1280, 1024, 768, 390, and 320 pixels; overflow, keyboard/focus, reduced motion, 26/9 marker semantics, and one-map initialization are asserted.

Final gates passed: Prettier check, ESLint, strict TypeScript, Vitest, production build, and the Phase 2S browser suite. Production-mode checks confirm `/design-review/v2` returns 404 while the real `/explore` route remains available.

## Approval Gate

The product owner must explicitly approve or reject: the real-readiness line, living Places index, simplified navigation/Search/Ways model, Candidate A map direction, and the lightly refined Home, contribution, and collection surfaces. Stop here until that decision; do not begin Phase 3.
