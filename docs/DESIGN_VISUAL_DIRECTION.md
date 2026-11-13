# Near / Elsewhere — Visual Direction Review

## Scope and decision

2026-09-13. Development review at `/design-review/v2` only; no production rollout is authorized. This visual pass supersedes D-044's flat map and wheel-driven index, without changing canonical content, ranking, identity, Saved, moderation, APIs, or database contracts. Earlier evidence remains intact.

## One visual language

- **Type:** local League Gothic display (`NE League`) and Arial UI/body; no third rendered site family. Mapbox retains its own basemap typography.
- **Color:** paper `#f3f3ed`, ink `#202521`, muted `#626962`, cobalt `#244bd7`. Photography and the warm city/blue water/green parks supply variation.
- **Layout:** 32px desktop / 16px mobile edges; 8px-based spacing; consistent navigation and visible keyboard focus.
- **Motion:** portal rotation/image change, straight searching filmstrip, index image reveal, selected-place entrance, packet opening. Reduced-motion overrides remove decorative animation. Scrolling remains native.

## Live references translated

[DB Union](https://db-union-awards.webflow.io/) informed the overscale identity, side navigation and image aperture. [HuyML](https://huyml.co/) informed image-first browsing, concise captions and index rhythm—not its loading delay or scroll control. [Mecha](https://mecha-xyz.webflow.io/) informed the contribution rail and large question chapters. [AREA](https://www.area.tech/) informed the tactile collection sleeve. After the core layouts, [Recent](https://recent.design/websites) and its [Gregor Collienne reference](https://gregorcollienne.com/) reinforced varied image proportions and restrained navigation. No additional animation library or custom cursor was added.

## Rendered changes

Home exposes all eight destinations and a keyboard/touch-operable Viva La Vida Explore portal. Loading uses twelve exact-place photographs in a continuous line, tied to real map readiness. Places keeps 100 records with native scroll, focus/hover preview and a separate mobile image sequence. Explore uses pitch 58°, bearing −22°, zoom 15.2, a single 3D Mapbox world, quiet context points and nine unchanged recommendations. Contribution retains location confirmation and editorial-review semantics. The collection opens into its four existing authored members.

Tablet identity/portal overlap, compressed type, long-name wrapping, mobile selected-preview close-button collision, and Ways/header collision were corrected. The navigation no longer marks both a destination and its query-based sibling active.

## Evidence and verification

Open the [screenshot gallery](../artifacts/design-redesign-visual-direction/index.html). Home, Loading, Places, Explore, Contribution and Collection are captured at 1440, 390 and 320px, with additional evidence at 1280, 1024, 768, 430 and 375px. Open packet, selected place, location confirmation and long-name states are included.

The eight-size browser matrix passed: 1440×900, 1280×800, 1024×768, 768×1024, 430×932, 390×844, 375×812, 320×700. It checks native wheel scrolling, the five requested long names, viewport width, menu focus return, loading, one map canvas, selection, packet links, location confirmation and uncaught page errors. Loading evidence holds the map request in the test only. An initial request-release race was corrected in the test; it was not an application failure.

Formatting, lint, strict TypeScript, ten focused tests and the production build passed. The final 1440/390/320 delivery-width flows passed again after the last responsive fixes. A screenshot-helper type annotation caught by the final build was corrected before the successful build. Production HTTP checks returned 404 for `/design-review/v2` and `/design-review/v2/explore`, and 200 for the unchanged `/explore` route.

## Remaining visual limitations

The exact-photo corpus has uneven lighting and source resolution. Basemap detail/trees depend on provider coverage, zoom and graphics capability; software-rendered evidence is not a real-device performance certification. Recommendation markers expose name/purpose on hover/focus, but quiet canvas context points still require selection for their preview. The Places composition is reference-informed, not a reproduction of HuyML's spatial canvas. These remain owner-review items, not claims of award-level parity. No production propagation has begun.

## 2026-09-20 visual refinement

The owner requested a design correction after reviewing the rendered system, specifically calling out fonts, colors, overlays, and generally uncomfortable visual choices. The review routes now use Newsreader for editorial headings and names, Arial for controls and supporting copy, cooler paper and blue-charcoal neutrals, and cobalt only for state and primary action. This supersedes D-045's pervasive League Gothic presentation but preserves its route structure, 3D map, content, and interaction model.

The shell is quieter and more consistent: the header is translucent paper rather than mixed-blend chrome; menu and search use a light side sheet; map controls and location utilities use matching bordered surfaces; Ways and selected-place panels share the same overlay language. Home has one rectangular city invitation instead of a rotated oval, Collections use clean image-led cards instead of cartoon folders, Events use date-led programme rows without decorative cobalt blocks, Routes use a restrained stop sequence, and Contribution uses conventional bordered fields and shorter question chapters. Mobile rules explicitly contain the wordmark and horizontal content, keep 44px-or-larger controls, and simplify supporting imagery.

All changes remain isolated to `/design-review/v2` through `visual-refinement.module.css`. No data, ranking, source, auth, security, or production-route behavior changed, and no production rollout is approved.

The final browser matrix covered Home, Explore, Places, Collections, Routes, Events, and Contribute at 1440×1000 and 390×844. Every route rendered its primary heading, stayed within the viewport, and reported zero broken images. The real map reached ready state; Ways, lens selection, selected-place close, Menu, Search, and search results were exercised in the rendered UI. Formatting, ESLint, strict TypeScript, all 146 Vitest tests, and the Next.js production build passed. The existing unrelated image-quality warning in the production Mapbox fallback test remains outside this review-only presentation change.

## 2026-09-20 owner-directed compact guide correction

The owner's second rendered review rejected the prior type pairing and identified four concrete presentation failures: a disconnected Home with excessive dead space, oversized place-detail typography and spacing, an unpleasant dark community panel with no mapped Visit details, and an event programme that lacked imagery and spatial context. D-047 supersedes D-046's typography and those layouts while retaining its product and production boundaries.

The live review now uses local Familjen Grotesk throughout, with a centered glass toolbar and a bounded Home grid. Place details use a shorter image/text hero, reduced heading and paragraph scales, a pale blue community surface, and the existing non-interactive location preview in Visit details. Events introduce four featured current listings with exact-place venue photography, clearer date/status/category emphasis, visual category panels for listings without exact media, and a Mapbox venue overview. The map currently includes 33 of 105 review listings: each point comes from an event-published coordinate or an exact normalized match to a verified review place. The interface states this coverage directly; no missing venue is geocoded or guessed.

Browser inspection covered Home, a verified place detail, Visit details and its loaded map, the community panel, featured Events, the mapped venue overview, programme cards, and 390px responsive layouts. The centered navigation, mobile containment, evidence labels, map attribution, and semantic listing anchors remain visible and keyboard-addressable. All work remains isolated to `/design-review/v2`; the production product is unchanged.

A subsequent 2549×1274 owner screenshot exposed a CSS sizing defect: the inline portal anchor resolved `height: 100%` to twice its 720px parent and painted beneath the Worth knowing rail. The portal is now an absolute block filling a bounded aspect-ratio frame; its headline has an explicit automatic top edge, the place rail remains in normal flow, and mobile establishes an explicit full-width frame with a smaller location card. Rechecks at 2549×1274, 1440×1000, and 390×844 report no portal/rail intersection.

## 2026-09-21 desirability and practicality correction

The owner rejected the corrected composition as still too generic and not persuasive enough to visit.
The latest pass therefore changes the information model as well as the surface. Home answers “where
should I go?” with one strong place, direct map/catalogue actions, and four useful starting moods.
Places no longer behaves like a text index with a detached active photograph: all 190 review records
are visible as image-led cards with activity, neighborhood, a concise reason to go, and grounded
traits. Place detail shortens the hero, brings the visit map and practical facts into a compact grid,
uses a neutral community state, and makes the next place visual.

Reference translation is deliberate. By Chudy contributes confident large photography and sparse
captions; Recent and Collect UI contribute a browsable visual grid and compact filters; Beautiful UI
contributes component-level state clarity; Open Source UI contributes the hand-drawn aqua/green
underline, quiet neutral stage, hairline borders, and focus-first restraint. Reddit research reinforced
using references as principles rather than copied screens, keeping hierarchy and real product flow
ahead of award-site effects, and limiting personality to typography, small hover responses, and one
accent system. There is no custom cursor, WebGL ornament, forced scroll, or new animation library.

The redundant review Routes chapter and its page are deleted. Production Explore removes the route-
creation entry points, while direct access to the established authored journey remains compatible for
existing links. The visual redesign remains isolated to `/design-review/v2`; the production change is
limited to removing the unwanted creator controls. All place identities, photographs, coordinates,
sources, ranking inputs, auth, Saved, moderation, database, and security contracts remain unchanged.

Browser verification passed the complete Home → Places → Explore → Collection → Contribution flow at
1440×900 and 390×844. Both runs checked viewport containment, loaded photography, the 190-card place
catalogue, one ready Mapbox canvas, map selection, collection opening, contribution point confirmation,
reduced motion, and uncaught page errors. The production `/explore` route was separately verified with
one ready canvas, zero horizontal overflow, List view present, and no route-creation control. Prettier,
ESLint, strict TypeScript, all 146 Vitest tests, and the optimized Next.js build pass. The existing
Mapbox fallback test still emits its known image-quality configuration warning without failing.

## 2026-09-21 city-model priority correction

The owner made the spatial model—not Search or Collections—the central product idea and supplied a
[Founders, Inc. reel](https://www.instagram.com/p/DdKqBZroONR/) showing a workflow from reference
photographs and annotations to extruded buildings placed in a navigable model. The review translates
that idea into an honest interaction with the data already present: Mapbox provides the 3D Vilnius
building geometry, and each discovery opens an exact, licensed, source-linked place photograph. The
UI does not claim to reconstruct historical façades or generate 3D assets from the photographs.

The desktop header now uses equal outer grid columns so its four chapter links are centered on the
viewport, not between unequal brand/action widths. The active chapter receives the existing
two-colour hand-drawn strike through its label. Search and the review-only Collections chapter, pages,
and presentation components are removed; production collection behavior is untouched. Events opens
with eight venue-photo cards in an asymmetric editorial wall before the mapped programme, and copy
clearly distinguishes a venue photograph from event imagery.

Home now leads with Gediminas’ Tower and a stronger five-place set, calls the map the city model, and
states the photo-to-place relationship. Shared art direction gives review photography consistent
contrast and saturation without modifying source assets or provenance. The 3D model moves to a closer
67° camera with warm terracotta building forms, blue water, and green parks; all 190 verified place
markers, one persistent map, reduced-motion behavior, attribution, and data boundaries remain.

Final verification passed Prettier, ESLint, strict TypeScript, all 146 Vitest tests, the 190-record
content/provenance audit, and the optimized production build. The complete 1440×900, 1280×800,
1024×768, 768×1024, 430×932, 390×844, 375×812, and 320×700 browser matrix passed the Home, Places,
city-model loading/selection, eight-photo Events, Contribution location, reduced-motion, overflow,
broken-image, and uncaught-error checks. The first desktop run exposed the city-model guide covering
the selected-place close button; the guide now leaves the DOM while a place is open, and the complete
matrix passed afterward. The real `/explore` route still renders one map canvas with no error overlay
or route-creation entry point.

## 2026-09-21 photo-city correction

The first reel response was rejected because it reduced the idea to an ordinary pitched Mapbox scene
and added a large dark explanation banner on Home. That banner and the Explore instruction overlay
are removed. Review Explore now opens on a light isometric city field where audited place imagery is
positioned from real coordinates. Seven recognizable landmarks use transparent, AI-assisted building
cut-outs derived from their audited source photographs; other places remain visibly photographic
planes. A scrollable landmark index provides a dependable selection path, while “Street map” exposes
the existing persistent Mapbox implementation as a secondary view.

This treatment demonstrates the reference sequence rather than claiming completed 3D reconstruction:
the cut-outs are photo-derived visual assets, not meshes, photogrammetry, historic models, or proof of
façade accuracy. Canonical media and attribution records remain unchanged. Desktop and mobile review
must verify the photo-city/map switch, landmark selection, place close/focus behavior, overflow, and
the absence of the rejected Home banner.

## 2026-09-22 map-first correction

The owner rejected the isometric photo board, its “Photo city / Street map” switch, and the floating
Explore title and catalogue controls. The review now uses one brighter daytime Mapbox canvas. Seven
photo-derived landmark cut-outs sit directly on their verified coordinates and behave as map markers;
their labels reveal only during hover, keyboard focus, or selection to keep dense Old Town readable.
All other verified places remain selectable through quiet points, and Ways is the only persistent
discovery control.

The active desktop navigation mark now paints behind the complete label, preserving every letter.
Fifteen shared editorial mark variants are distributed across Home, Places, Events, and Contribute:
soft and double crosses, short/wavy/double/offset/shadow underlines, overline, highlighter, diagonal,
circle, brackets, dots, corner, and halo. Each mark is decorative CSS behind an unchanged text node;
it does not replace text, add inaccessible imagery, or alter the content hierarchy.
