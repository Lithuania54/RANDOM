# Post-V1 Visual Redesign — Phase 2

**Status:** **REJECTED BY PRODUCT OWNER — VISUAL DIRECTION.** Preserved as historical evidence;
Phase 2R supersedes its visual decisions.  
**Date:** 2026-09-11  
**Boundary:** `/design-review/v2` only. No production rollout or Phase 3 authorization.

## What was built

The Vilnius Field Ledger is implemented as one navigable mini-product: Home, real-map Explore,
the 26-record Vilnius index, dynamic place records (including MO Museum and SODAS 2123), the
real Four versions of Vilnius collection, and a guided contribution prototype. All content comes
from the verified fixture corpus and existing media, ranking-explanation, collection, and
contribution contracts. Review CSS and React components are isolated in
`src/features/design-redesign-v2/`.

## Rendered typography

Familjen Grotesk is the sole display face. It carries the giant wordmark, Lithuanian place names,
navigation, numerals, map labels, and mobile headings. Manrope remains the body and dense-interface
face. Instrument Serif is not used by the prototype; the root layout still emits its existing font
resource, a limitation of nesting beneath the unchanged production layout.

- New self-hosted Familjen variable WOFF2: **33,452 bytes**.
- Existing Manrope variable source: **165,420 bytes**.
- Existing Instrument Serif source, visually unused: **70,012 bytes**.
- Browser-observed transferred fonts on Home: **139,557 bytes** across the generated Familjen,
  Manrope, and root Instrument resources.

## Navigation and signature entry

The physical contents binding is **252 px open on 1440 Home**, **224 px at 1024**, **184 px at
768**, and **64 px closed on editorial/Explore desktop**. At 390/320 it becomes a 52 px masthead
with a full-screen native `dialog` Index. The Index restores trigger focus, closes with Escape,
scrolls safely, and separates six chapters from Saved/account utilities.

Viva La Vida is a tomato pull-tab physically connected to the life line. Its resting edge exposes
the full name; hover/focus/touch begins the pull while the native link navigates immediately to
Explore. Enter works and reduced motion collapses the transition to 0.01 ms.

## Explore Index, search, and map

The Index combines eight current lenses, only canonical category/trait links, and one dated
editorial edition: **Beyond the Postcard**, seven verified records, explicitly curated and
non-algorithmic. Search matches only name, neighbourhood, category, and traits.

Explore reuses the existing lazy Mapbox boundary, camera, fallback, adaptive detail, and selection
framing. It initializes one map. Review-only CSS turns markers into paper/soot two-digit register
Beacons, with a tomato notch for strong matches, distinct focus, and a selected tomato disk plus
rectangular Field Record flag. A horizontal folio rail is the semantic list equivalent. Selected
URLs use browser history, and Back/Forward rehydrates selection from the URL.

## Places, Field Record, and detail

Places uses large ruled rows instead of cards. Hover and keyboard focus update one stable desktop
preview; mobile rows retain name, neighbourhood, category, and trait and navigate without hover.
Search and dated-edition views keep honest counts.

The Field Record explicitly states that no approved exact-place photograph exists and includes a
real record number, name, neighbourhood, category, editorial sentence, and verification state. It
is demonstrated with SODAS 2123 in Places/selection and a complete detail route. MO Museum detail
keeps exact-image credit, factual context, trait-backed explanation, separated community context,
and source utilities.

## Collection and contribution

The collection is a restrained archive sleeve that opens into the real four-member ordered contact
sheet: Lukiškės Prison 2.0, MO Museum, Užupis Art Incubator, and Bernardine Garden. All four happen
to have approved exact photos, so the implementation does not falsely substitute a Field Record.

Contribution recomposes the existing new-place fields into seven focused steps: name, category,
address, bounded location point, factual description, evidence URLs, and reviewer reason. Values
survive step changes and feed a growing dossier. Native constraints match current lengths/bounds.
The final state explicitly performs no write.

## Responsive and accessibility decisions

The same system was visually reviewed at 1440, 1024, 768, 390 × 844, and 320 px. Mobile removes the
spine, keeps a normal-scrolling form, makes the folio rail horizontally readable, and presents
selection as a bottom record. Automated checks found **0 px horizontal overflow** on all six
representative routes at every target width. Semantic landmarks, real links/buttons, skip link,
`aria-current`, `aria-expanded`, visible 3 px focus, native dialog modality, map region/list
alternative, explicit non-colour labels, and reduced-motion CSS remain present.

## Performance comparison

The reproducible development browser capture reports:

| Measure | Phase 2 review | Stage 12 reference | Reading |
| --- | ---: | ---: | --- |
| Explore transferred JS | 665,185 B | 748,348 B constrained production | Review is below the existing byte budget, but dev/prod are not directly comparable |
| Explore LCP | 536 ms | 548 ms desktop | Same local class; not field data |
| Explore map ready | 2,921 ms | 2,835 ms desktop | +86 ms, still below the 4 s desktop budget |
| Explore sampled INP | 512 ms | 368 ms constrained | Single dev-mode map-selection sample; remains a concern, not a release claim |
| Explore CLS | 0 | 0 desktop | No observed shift |
| Home LCP / CLS | 1,652 ms / 0 | n/a | Two above-fold exact images |
| Home image requests | 2 / 79,174 B | n/a | MO Museum plus Bernardine Garden |

The Home dev bundle observation (1,071,636 transferred script bytes) includes development runtime
and is not a production budget result. Production cannot expose the review route by design, so a
comparable production prototype bundle is unavailable. No dependency, canvas, or second map was
added.

## Evidence and compromises

The 21 required captures plus one mobile Edition state and the machine-readable report live in
`artifacts/design-redesign-phase-2/`. The only ignored console item is the repository’s pre-existing
missing `/favicon.ico`; review routes produced no console errors, page errors, or request failures.

Compromises and unresolved concerns:

- The unchanged root layout still transfers Instrument Serif even though Phase 2 does not style
  with it; production propagation should reconsider route-scoped font loading.
- Explore sampled INP and the +86 ms map-ready delta need production-mode/physical-device study
  before rollout.
- At 320 px, the Home composition is deliberately dense and the folio rail exposes only two records
  at once; both remain operable but need owner judgment.
- The collection cannot honestly demonstrate a no-photo member because all four canonical members
  have approved exact photography.
- Routes and Events appear in the contents model but link to bounded existing review contexts; they
  are not additional Phase 2 page designs.

## Owner review gate

Owner feedback is required on the Field Ledger direction, Familjen, open/closed binding widths,
Viva resting exposure, map folio density, Places row scale, collection object, contribution cadence,
and whether a future production Home should replace the root Explore redirect. Completion of this
prototype does not authorize production propagation or Phase 3.
