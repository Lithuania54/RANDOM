# Post-V1 Visual Redesign — Phase 2R

**Status:** Implemented in review routes; ready for product-owner visual review.  
**Date:** 2026-09-12  
**Boundary:** `/design-review/v2` only. Phase 2 is rejected; production and Phase 3 remain unchanged.

## Rendered reference breakdown

The four primary references were opened in Chrome, inspected at 1440 and 390, and exercised through
their menus, project navigation, and scroll states. Captures are retained under
`artifacts/design-redesign-phase-2r/references/`.

### DB Union — Home

- **Geometry:** a full-viewport wordmark is the page architecture. A central circular moving-image
  aperture interrupts the letters; festival marks and navigation sit at the edges. Negative space
  below the title carries very small credits.
- **Typography/color:** ultra-condensed display type at image scale, compact sans metadata, near-black
  on `rgb(244, 243, 237)`. Color arrives through documentary footage rather than UI accents.
- **Components/motion:** one circular menu becomes a full-screen typographic menu. The image aperture,
  title, and scroll instruction behave as one composition rather than hero content plus a CTA.
- **Character:** recognizable from the cropped word, circular aperture, and extreme large/tiny scale
  contrast even with brand and color removed.

### HuyML — Places

- **Geometry:** a fixed full-viewport spatial stage, not a table. Edge navigation, a huge active index,
  one central active image, restrained project metadata, and a faded vertical field of adjacent work
  create depth without cards.
- **Typography/color:** BT Glyphius and BT Grotesk pair characterful editorial names with compact UI.
  The loaded work stage is almost monochrome (`rgb(236, 236, 236)`); project photography supplies
  color. The mobile loader uses one momentary coral accent.
- **Components/motion:** wheel/scroll advances a selected project; the image, number, title, metadata,
  and distant project list transition together. Mobile makes the number, image, and active title a
  vertical composition rather than compressing the desktop field.
- **Character:** off-axis imagery, oversized count, quiet edge labels, and depth through faded inactive
  names make it read as a portfolio experience rather than a directory.

### Mecha — Contribution

- **Geometry:** desktop is split roughly one-third/two-thirds. A full-height sticky context rail holds
  identity and the chapter list while native vertical scroll reveals large editorial chapters on the
  right. Mobile removes the rail and makes the headline and line object a long first chapter.
- **Typography/color:** Flecha M supplies large editorial headlines; Neue Haas Grotesk carries small
  UI. White and ink dominate; a single deep berry action appears rarely.
- **Components/motion:** chapter labels persist while headings, media, evidence, and metrics arrive in
  long scroll sections. The active chapter changes with progress; no next-step wizard controls the
  experience.
- **Character:** technical line imagery, editorial serif copy, and a persistent manifest make the page
  feel like an unfolding argument rather than a form.

### AREA — Collections

- **Geometry:** extreme white space frames one centered object. The projects view presents a single
  horizontal row of folder objects with tiny labels and a fixed centered wordmark; mobile preserves the
  object-first hierarchy.
- **Typography/color:** neutral system sans and pale steel identity recede behind project-specific,
  saturated folder colors. Type is deliberately secondary.
- **Components/motion:** folders have dimensional tabs, gradients, project marks, cursor affordance,
  and enough separation to feel individually ownable. Opening Projects replaces the hero object with
  the folder collection rather than adding a conventional grid.
- **Character:** sparse desktop-object staging and dimensional folders remain recognizable without
  logos or page copy.

## Typography trial

The rendered specimen tests all required Lithuanian names. **League Gothic + Newsreader** is selected
over Archivo Narrow + Bodoni Moda. League Gothic is closer to DB Union's decisive compressed display
logic; Newsreader retains HuyML/Mecha editorial contrast while staying sturdier across long names and
mobile. A neutral system sans will handle compact UI. Familjen, Instrument Serif, and Manrope are not
part of the Phase 2R visual system.

## Rebuild thesis

Composition preceded color. Home uses a cropped wordmark plus an image aperture and edge
destinations; Places uses an active image/list stage; Contribution is a native-scroll vertical story;
Collections use tactile project folders; Explore returns visual priority to the map. Shared coherence
comes from the League Gothic/Newsreader relationship, restrained UI type, confident image crops, and
a quiet ultraviolet accent—not a repeated metaphor, border, or numbering system.

## Final visual system

The chosen palette is paper `#f2f3f0`, ink `#16181b`, soft ink `#65686b`, mist `#d9dcda`,
ultraviolet `#6546ef`, and signal chartreuse `#d6ff47`. Neutral space and verified photography remain
dominant. Ultraviolet identifies high-value objects and interactions; chartreuse appears only as a
small active signal. The candidate neutral-only treatment was useful for composition testing but was
not selected as the final treatment.

League Gothic owns expressive display moments; Newsreader carries place names, narratives, and
editorial hierarchy; the system stack handles compact controls and metadata. Four self-hosted WOFF2
files total 111,556 bytes and include Lithuanian glyph coverage. No UI or motion dependency was added.

## Implemented surfaces

- **Home:** the full viewport is composed around cropped `NEAR / ELSEWHERE` typography, edge
  destinations, one documentary image aperture, and a small counter-image. `VIVA LA VIDA` lives
  inside the aperture and opens Explore by click, touch, or keyboard; reduced motion removes its
  movement without removing the affordance.
- **Places:** the 26-place index, active count, evidence image, identity, and subdued adjacent names
  operate as one HuyML-informed spatial stage. Hover and keyboard focus update the same active state.
  Missing photography is explicit and uses an abstract evidence object rather than invented imagery.
- **Contribution:** seven real questions unfold through native vertical scroll. A sticky context rail
  tracks the active chapter on desktop; mobile becomes a single editorial narrative. Existing field,
  validation, evidence, review, and no-write semantics remain intact.
- **Collection:** one tactile ultraviolet folder changes from closed object to an open fan of four real
  member sheets. Mobile uses a separate stacked composition rather than shrinking the desktop fan.
- **Explore:** the map is the environment rather than a dashboard background. A light header,
  horizontal place ribbon, integrated selected-place sheet, and one rounded Ways control replace the
  rejected sidebar, boxes, and table rail. Selection and URL/history behavior retain exactly one
  `WorldScene` and one map initialization.
- **Ways into the city:** a dark editorial layer groups quick moods, supported interests, real
  collections, and search without presenting a permanent filter wall. The global menu is likewise a
  full-screen typographic composition, with focus restoration and Escape behavior.

## Desktop and mobile decisions

Desktop uses spatial overlap, large/tiny scale contrast, fixed edges, and deliberate negative space.
At 390 and 320 pixels, Home reorders its type and aperture, Places becomes image-first, Contribution
drops the sticky rail, the folder becomes a readable stack, and Explore keeps the map full-bleed with
thumb-reachable controls. Automated checks cover both mobile widths and reject horizontal overflow.

## Visual self-critique

1. **Where is Home still generic?** Only the small destination list is conventional. The cropped
   wordmark, irregular aperture, and integrated trigger give the first viewport its own identity.
2. **How close is Places to HuyML's rhythm?** It closely follows the reference's active-image/index
   relationship, faded depth, edge labels, and extreme count scale while using original content.
3. **Does Contribution feel experiential?** Yes. Long chapters, scale changes, persistent context, and
   native progression make the questions feel narrated rather than stepped through.
4. **Is the collection object memorable or gimmicky?** It is distinctive but functional: opening it
   reveals the actual collection members, and the physical metaphor never replaces navigation.
5. **Does Explore still look like a dashboard?** No. The map fills the viewport and secondary controls
   collapse into one Ways object or appear only when context requires them.
6. **Are too many borders visible?** No. Rules remain primarily on form inputs and candidate
   separators; typography, imagery, and space carry most hierarchy.
7. **Is typography repetitive?** Newsreader recurs as editorial glue, but League Gothic dominates only
   Home and system UI handles controls. Page geometry changes substantially by task.
8. **Is color doing too much work?** No. Photography and neutrals dominate; violet and chartreuse mark
   objects or state rather than manufacturing hierarchy.
9. **Does mobile feel intentionally designed?** Yes. Each required surface has a distinct 390/320
   composition, with readable type, direct interaction, and no horizontal overflow.
10. **What remains from Field Ledger?** No visible ledger, archive spine, tomato, folio decoration, or
    universal ruled-card grammar remains. Evidence and verification language survives because it is
    product truth, not art direction.

## Accessibility and performance

Semantic headings, links, labels, native fields, visible focus, Escape-to-close, focus restoration,
keyboard-equivalent Places activation, and reduced-motion behavior are retained. Hidden layered
content is removed from the accessibility tree with `aria-hidden` and `inert`. The rebuild adds no
runtime library, no smooth-scroll replacement, and no second map canvas. Its only new runtime assets
are the four 111,556-byte source font files; Next.js subsets and serves them through the existing font
pipeline.

## Evidence, files, and verification

Reference, type-trial, and final screenshots live in `artifacts/design-redesign-phase-2r/`. The final
set includes every required Home, menu, Places, Contribution, Collection, and Explore state at 1440,
390, and 320 where requested. The implementation is isolated to `src/app/design-review/v2/`,
`src/features/design-redesign-v2/`, Phase 2R font assets, the dedicated Playwright configuration, and
Phase 2R unit/browser tests. Historical Phase 1 and rejected Phase 2 evidence remain intact.

The dedicated browser suite passes 15/15 checks, including keyboard menu behavior, hover/focus state,
native contribution scroll, folder open state, responsive overflow, real Mapbox readiness, URL
selection, and the one-map invariant. Repository formatting, Prettier check, ESLint, strict TypeScript,
and the Next.js production build pass. Vitest passes 27/27 files and 138/138 tests, including the 6/6
focused Phase 2R integration checks. In the production server, `/design-review/v2` and
`/design-review/v2/explore` return 404 while the real `/explore` returns 200 with one ready map surface,
one `WorldScene`, and one initialization.

## Remaining compromises and approval boundary

HuyML's animated desktop reference rendered black in the first headless capture; a loaded mobile
capture plus direct browser inspection records its actual composition. Places without a verified exact
photo intentionally use an authored no-photo object. Because review routes are development-only, their
production asset cost is not benchmarked as a shipping route.

Phase 2R is ready for visual review, not approved for production. Production routes are unchanged,
review routes continue to return 404 in production, and Phase 3 must not begin until the product owner
explicitly approves this direction.
