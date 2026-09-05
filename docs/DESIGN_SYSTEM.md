# Design System and Direction

## Design thesis: Spatial Editorial

The interface should feel like a small, living piece of the world edited around one person. The map owns 70–90% of the default explore viewport. Typography, imagery, motion, and floating controls provide narrative hierarchy without turning the map into a dashboard background.

The visual order is: **world → discovery → match rationale → community context → controls**.

## Stage 3 visual reset: Editorial Earth (approved working foundation)

On 2026-08-30 the product owner rejected the green/lime, dark-first **Living Cartography visual skin**. The interaction thesis remains valuable: a world-dominant scene, interpretive lenses, ranked Beacons, editorial selection, community context, and a semantic list. The new working art direction is **Editorial Earth**: Google Earth-like immersion, high-end editorial hierarchy, architecture/travel photography, and modern product utility without HUD, cyber, neon, or AI-startup styling. Earlier direction studies remain historical evidence rather than current visual guidance.

Editorial Earth is light-first and uses warm white `#f7f4ed`, charcoal `#20221f`, stone `#cbc8c0`, muted forest `#234e3f`, cobalt `#265ec8`, and vermilion `#d94a2f`. Manrope is the sole interface/body face. Instrument Serif is limited to editorial display headlines; both families are self-hosted from licensed repository assets so the review is independent of font-network availability. Mono is removed from regular UI. Controls use sentence case, natural language, and normal readable sizes. Developer terms, ranking internals, fixture status, and stage labels do not appear in the product surface.

Four token-backed Mapbox treatments are implemented in the dev review page: **A · Natural Editorial**, **B · Monochrome Earth**, **C · Soft Realistic**, and **D · Contemporary Atlas**. On 2026-08-31 the product owner approved Editorial Earth as the working visual foundation and provisionally approved Contemporary Atlas, the Aperture Beacon, Editorial Folio, warm neutral UI, restrained typography, real photography, and minimal chrome. These are locked working components during Stage 3.5; the Pocket World camera treatment is not yet accepted.

Photography now leads selection and supports list scanning. Nine licensed Wikimedia Commons images cover Lukiškės Prison, Bernardine Garden, the National Gallery, Vilnius University, Žvėrynas, MO Museum, Energy and Technology Museum, Halės Market, and the Defensive Wall Bastion. Open Gallery and Glass Quarter retain clearly marked Vilnius study images until exact licensed media is available. Every image record carries alt text, credit, source URL, license, and exact-place status.

## Reference synthesis

The references are inputs, not templates:

- [Recent Websites](https://recent.design/websites) and [OG Images](https://recent.design/og-images) use compact typography, persistent light chrome, asymmetric multi-column density, and content-led thumbnails. Borrow their editorial workbench quality, not fixed sidebars.
- [Collect UI](https://collectui.com/) demonstrates fast visual scanning and broad pattern coverage. Its centered promotional hero and pill-heavy navigation are useful negative references for the product shell.
- [SEESAW Design Tools](https://www.seesaw.website/category/design-tools) combines a strong typographic introduction, persistent taxonomy, and generous gallery rhythm. Borrow the confidence and scanability, not the desktop catalogue frame.
- [Spline Components](https://docs.spline.design/designing-in-3-d/scenes/components) reinforces reusable scene components and instance variations. If Spline is introduced, build one optimized identity scene with reusable variants rather than per-screen scenes.
- [React Bits](https://www.reactbits.dev/get-started/index) is an interaction vocabulary, not a component mandate. Any adopted effect must communicate depth, selection, or transition and pass reduced-motion and mobile checks.
- [HorizonX Explore](https://horizonx.so/explore) shows media-first browsing, large visual previews, and a strong desktop-to-mobile collapse. Borrow preview confidence and variable scale, not its commerce cards or visual defaults.

Across the set, the useful synthesis is disciplined chrome around expressive content, confident image scale, restrained typography, and state-specific composition. Several references retain desktop-like density or overlay-heavy promotion at narrow widths; this product must do better on mobile.

## Three design directions (historical Stage 1 evidence)

### A. Quiet Field Notes — restrained

An almost full-bleed, desaturated world with precise black-and-bone typography. Beacons are small engraved rings; a selected discovery unfolds as a calm editorial margin note. Lenses appear as a compact text index. Motion is limited to camera easing, line drawing, and masked image reveals.

**Strengths:** clarity, accessibility, performance, premium longevity.  
**Risk:** may feel like a beautifully art-directed map rather than a new discovery behavior.

### B. Living Cartography — balanced, recommended

A cinematic pitched world framed by sparse atlas coordinates and one strong image surface. Beacons have physical depth and incomplete match rings. Lenses behave like interpretations of the city: changing one updates Beacon rank, a short editorial cue, and restrained lighting. Discovery details interrupt the composition—side folio on wide screens, swipeable scene/bottom sheet on mobile—without permanently shrinking the world.

**Strengths:** distinctive but legible, strong brand system, feasible with Mapbox Standard, adaptable to mobile.  
**Risk:** requires careful synchronization between React state, map camera, and motion.

### C. Orbital Theatre — experimental

The city is staged as a dark circular aperture with strong edge falloff. Controls orbit the visible terrain; selection pulls a Beacon toward the foreground and reveals editorial fragments spatially. Surprise Me becomes a scanning pulse across the aperture. Explorer DNA uses a lightweight abstract Spline object.

**Strengths:** memorable signature, high emotional impact, strong launch-film potential.  
**Risk:** highest GPU cost, greatest map occlusion, weakest dense-information and one-handed ergonomics.

## Stage 1 comparative evidence

The isolated [design lab](../design-lab/README.md) implements the same six review states for each direction. Eighteen captures cover 1440×1000 desktop Explore, selected, onboarding, and Beacon-board states plus 390×844 mobile Explore and selected states. Scores are evidence-based design judgments on a 1–10 scale, not usability-study results.

| Criterion | Quiet Field Notes | Living Cartography | Orbital Theatre |
| --- | ---: | ---: | ---: |
| Product-thesis fit | 8 | 10 | 8 |
| Distinctiveness | 7 | 9 | 10 |
| Visual hierarchy | 10 | 9 | 7 |
| Explore clarity | 10 | 8 | 6 |
| Selected-place storytelling | 8 | 10 | 9 |
| Onboarding expression | 8 | 10 | 9 |
| Beacon coherence | 9 | 9 | 8 |
| Mobile ergonomics | 9 | 9 | 7 |
| Accessibility confidence | 9 | 8 | 7 |
| Feasibility and performance | 10 | 8 | 6 |
| **Total / 100** | **88** | **90** | **77** |

The evidence supports **Living Cartography** as the strongest whole-product direction: it best makes discovery feel interpretive, gives place imagery an editorial role, and survives the mobile collapse. Quiet Field Notes is the clearest utility and fallback language. Orbital Theatre is memorable but should remain bounded to Explorer DNA or Surprise Me because its aperture reduces usable map area.

### Typography and color studies

| Direction | Display / interface / data | Prototype palette |
| --- | --- | --- |
| Quiet | Newsreader / IBM Plex Sans / IBM Plex Mono | paper `#f1ede4`, ink `#19211f`, atlas blue `#225e8d`, signal red `#db4a32` |
| Living | Instrument Serif / Manrope / IBM Plex Mono | deep green `#091512`, cream `#eee2c5`, relevance `#b9e64c`, event rust `#d2693c` |
| Orbital | Bricolage Grotesque / DM Sans / Space Mono | stage `#11110f`, chalk `#ddd6c5`, brass `#b89b60`, clay `#9f5941` |

These are OFL prototype candidates loaded from Google Fonts; production must self-host selected weights and preserve license notices. The CSS/SVG art is an intentional rights-safe placeholder, not place photography.

### Interaction findings

- Every direction uses one nine-state Beacon contract: default, high, medium, hover, focus, selected, community, happening-now, and cluster. Arc, dash, double core, pulse plus text, and grouped dots make color redundant.
- Field Notes lenses act as a numbered editorial index; Living lenses alter the atmosphere and interpretation; Orbital lenses form a stage cue rail. All resolve to the same ranked-state model.
- Motion is limited to recenter easing and the temporal Beacon pulse. Reduced-motion mode collapses both to immediate state changes.
- Mobile uses horizontal lens access, a 44px Beacon/control target, preserved map context, and a direction-specific discovery rail. Selection becomes a two-part editorial sheet rather than a scaled desktop overlay.
- The static lab has zero runtime dependencies and no WebGL. It validates composition and responsive behavior, not Mapbox/Spline GPU cost; those remain later-stage performance gates.

## Stage 2 realization (historical)

The production shell adopts **Living Cartography** as its primary language, Quiet Field Notes for the semantic list, and no Orbital treatment outside future signature moments. The implementation keeps the world dominant, renders nine ranked Beacons, and lets a selection recompose the scene rather than permanently introducing a sidebar. Desktop, list, 390×844 mobile, mobile selection, and 320px narrow states are captured in `artifacts/stage-2/screenshots/`.

Stage 2 uses a purpose-built CSS/SVG spatial surface behind `WorldScene`; it is explicitly labeled as non-navigational and contains no Mapbox code. Beacon state, lens changes, selection, the mobile recommendation rail, and reduced-motion behavior are real interactions. Ranking values, travel minutes, imagery, and all 36 records remain clearly marked development fixtures requiring verification.

The selected token implementation lives in `src/styles/tokens.css`: deep green `#091512`, paper `#eee2c5`, relevance lime `#b9e64c`, and event rust `#d2693c`. Instrument Serif, Manrope, and IBM Plex Mono are loaded through `next/font`, which self-hosts the emitted font assets rather than making runtime Google Fonts requests.

## Stage 3 Mapbox realization

The temporary SVG is replaced by one persistent, direct Mapbox Standard surface. Token-backed browser evidence now covers all four Editorial Earth treatments, desktop Explore/selected/list, 390×844 Explore/selected, day/dusk/night, and low quality. D · Contemporary Atlas is the provisional startup treatment at z13.45 / p42 / b−28 with the faded Standard theme, balanced place/road labels, cobalt Beacon signal, day light, and high quality.

Mapbox supplies dawn/day/dusk/night, theme, labels, detailed 3D, and terrain. Semantic configuration and CSS atmosphere change without remounting the map. High/medium/low tiers remove terrain and detailed objects progressively while preserving nine Beacons, attribution, selection, and the list. Desktop selection occupies the right 56% as an image-led editorial folio while camera padding protects the left field. At 390×844, the map retains the upper 20% and selection becomes a scrollable photo-led sheet with fixed Save and Route actions.

The token-missing fallback now uses neutral Editorial Earth photography and an index action. Editorial Earth approval is resolved; the physical mid-range-device thermal session and Pocket World camera approval remain open in `docs/MAPBOX_SPIKE.md`.

## Stage 3.5 Pocket World refinement (proposal)

The live review now compares eight authored cameras across **city**, **district**, and **local** scales rather than mechanically enumerating settings. The working local model is z15.25 / p67 / b−32 with an approximate 1.2km discovery field. It is the first candidate where buildings read as volumes and recommendations feel anchored in a current area while street and neighborhood context remain understandable. City z14 remains an orientation state; district z14.65 is the controlled descent between city and local.

The local desktop selection camera is z16.05 / p68 / b−26 with right-side padding for Editorial Folio. Mobile starts at z15.5 / p62 / b−27, displays at most six map Beacons, and uses z15.7 / p62 / b−27 plus lower sheet padding on selection. Closing selection restores the authored Explore camera. Movement uses a 680ms `easeTo` and becomes immediate under reduced motion; no theatrical flyover or idle camera motion is introduced.

High quality enables Standard 3D buildings plus local-detail landmarks, trees, and facades. Terrain is a separate opt-in 0.3× study and remains off in the proposal because central Vilnius elevation is unlikely to add enough legibility to justify another raster source. POI, transit, indoor, admin-boundary, and landmark-icon labels are off. Place and road labels remain for orientation; Mapbox Standard does not expose road shields separately from road labels. Warm daylight fog, restrained horizon blending, and scale-specific edge haze reduce distant authority without masking or warping accurate geography.

Aperture Beacons use a two-meter marker altitude, subdued occlusion, small broad/near scale adjustments, and names for only the top three candidates at close zoom. Mobile renders the first six geographic Beacons while the semantic rail retains the full ranked set. This proposal requires product-owner screenshot review before Stage 3.5 can be accepted; Stage 4 remains blocked.

## Composition rules

### Desktop

- Default explore state: world occupies at least 75% of the viewport.
- Avoid a permanent product sidebar. Identity, location, lens, and recenter controls sit at separate edges.
- Selection may recompose the screen: a 32–44rem editorial folio can enter from an edge while camera padding keeps the selected Beacon visible.
- Use alignment to geographic features and image edges, not a universal card grid.

### Mobile

- Default to an almost full-screen world with a thumb-reachable lens trigger and recenter control.
- A tap opens a compact discovery scene; upward drag reveals details; horizontal swipe advances through the ranked set.
- Preserve map context behind sheets, but provide a full semantic list alternative.
- Avoid hover dependencies, tiny rings, edge-only controls, and competing vertical gestures.

## Beacon system

A Beacon communicates personal relevance, not merely coordinates.

- **Core:** category/identity glyph or small solid center with an accessible label.
- **Primary ring:** match strength; never use ring completion as the sole encoding.
- **Secondary treatment:** dashed or offset ring for community origin.
- **Temporal state:** one low-frequency pulse only for “happening now.”
- **Selection:** increased scale, contrast, depth, and a map-camera relationship.
- **Cluster/area:** a different aggregate form, never a pile of Beacons.

V1 should render 5–15 interactive HTML/SVG Beacons for expressive states and maintain a WebGL layer path for density/cluster views. Each Beacon needs an equivalent list item and at least a 44px touch target even when its drawn form is smaller.

## Token direction

Tokens remain semantic. The Stage 3 reset keeps world, surface, text, signal, spacing, radius, and motion roles in `src/styles/tokens.css` while replacing the superseded dark green/lime values.

```css
:root {
  --world-background: #e8e5de;
  --surface-paper: #f7f4ed;
  --text-primary: #20221f;
  --text-muted: #666963;
  --signal-relevance: #234e3f;
  --signal-focus: #265ec8;
  --signal-event: #d94a2f;
  --signal-community: #8c6844;
  --radius-control: 999px;
  --radius-sheet: 18px;
}
```

Use an expressive editorial face only for display moments and a highly legible sans for controls, data, and body copy. Select and license actual families in Stage 1; do not silently depend on remote fonts. Use a restrained 4px spacing base with larger 24/32/48px editorial jumps. Rounded geometry belongs to controls and mobile sheets, not every content region.

## Image and copy treatment

Photography is place evidence, not decoration. Prefer authored wide crops, visible texture, natural light, and meaningful alt text. Avoid generic destination stock. Discovery copy should contain one specific editorial sentence, then factual context. Do not over-explain the interface.

## Motion language

Limit the product to four signature patterns:

1. camera continuity for spatial context;
2. Beacon focus/selection depth;
3. masked editorial image reveal;
4. Discovery Pulse for Surprise Me.

Time-lens lighting transitions are an extension of camera/context motion, not a fifth decorative system. Respect `prefers-reduced-motion`; reduced mode uses direct state changes and opacity no longer than 150ms. Do not run idle particle, cursor, glow, or floating loops.

## Accessibility and performance gates

- Every map action has a semantic control and list alternative.
- Visible focus, logical tab order, screen-reader names, contrast, 44px touch targets, and reduced motion are release gates.
- The shell must render useful context before Mapbox initializes and show a non-WebGL fallback if support is unavailable.
- Load Spline only for opted-in signature moments; never alongside an already stressed 3D map on low-power mobile.
- Stage 1 prototypes must be tested at 390×844, a mid-range mobile performance profile, and a desktop viewport before selection.

## Stage 3.75 Journey Playground (proposal)

Editorial Earth remains evidence for warm paper, real photography, disciplined hierarchy, and minimal chrome, but the product owner rejected its sterile total effect. Journey Playground is the next isolated proposal; it does not yet replace production-route styling.

### Core grammar

- **Journey Line:** a tomato-red authored route with numbered stops, a paper knockout, and sparse hand-lettered SVG annotations. It draws once on entry, stays geographically secondary, and becomes static under reduced motion.
- **Palette:** paper `#F4F0E6`, ink `#161616`, sky `#6BBEF5`, tomato `#F05A43`, sun `#F5C842`, grass `#73B85A`, purple `#8067C9`, and pink `#F08BAC`.
- **Typography:** a compact, heavy contemporary grotesk treatment for short display statements; Manrope remains the sole UI/body face. Instrument Serif is limited to sparse human notes. A production display font requires licensing and self-hosting before propagation.
- **Objects:** museum/ticket, street/paste-up, food/receipt, nature/trail card, night/poster, event/invite, and community/hand-mark. Category must be readable from form and label, not color alone.
- **Photography:** use taped contact-sheet crops, cutouts, open edges, and restrained overlap. Every review image remains labeled; no crop may imply unverified place evidence.

### Homepage directions pending approval

1. **A · Road Trip Scrapbook — recommended:** strongest time-to-route narrative and most natural Journey Line use.
2. **B · City Sticker Book:** strongest category grammar and playful choice; highest chaos risk.
3. **C · Living Poster Map:** strongest typographic/map scale and event continuity; densest mobile crop.

The recommended whole combines A's narrative, C's large geographic/poster field, and B's object system. Time, budget, travel mode, and mood remain visible in all three.

### Map, Beacon, selection, and events

Mapbox Standard remains the geographic base. Three custom-theme treatments are under review: **Bright Journey** (recommended), **Printed City Atlas**, and **Street Playground**. The camera range returns to city context at z13.95–14.25 and p20–46 after D-014's close Pocket World was rejected.

The Beacon families are **Route Stop** (recommended), **Sticker Mark**, and **Stamp**. Route Stop threads a compact category-colored capsule through the Journey Line; Sticker Mark is for higher-energy temporary states; Stamp implies collection/completion. All retain semantic labels and 44px controls.

Selected place uses a photo cutout, “FOUND” stamp, verified address/source, why-it-matches block, and a route fragment. Event cards use invite/poster folds and explicit live-state hierarchy. The six review events are fictional visual specimens and must always display **NOT A REAL EVENT**; no design-review values may enter product data.

### Reference synthesis

- [Haoqi](https://haoqi.design/?ref=refs.gallery): object confidence and grid, without cyber/AI tone.
- [Furrend](https://furrend.xyz/?ref=refs.gallery): saturated warmth and framed collage.
- [LaManna Bakery](https://www.lamannabakery.com/?ref=refs.gallery): bold words and category objects.
- [Daniel Sun](https://danielsun.space/?ref=refs.gallery): graph-paper scaffold and open crop, without premium SaaS sterility.
- [Adero](https://adero.netlify.app/?ref=refs.gallery): compressed type and printed grain.
- [Huy ML](https://huyml.co/?ref=refs.gallery): irregular portfolio canvas, controlled for readability.
- [Nuggets](https://nuggets.earthalliance.org/?ref=refs.gallery): pasted event cards and contact-sheet rhythm.

Motion is limited to route draw, stamp-in, event unfold, selected map shift, and a contact-sheet clip. There is no scroll-jacking, cursor effect, idle motion, or animation soup.

## Stage 3.8 Journey Playground × 3D Pocket World

Stage 3.75's approved narrative and object language now sits over a physical Mapbox Standard city, not a flat poster map. This merge was review-only during Stage 3.8; D-017 now accepts Bright Pocket for production propagation.

### 3D treatment hierarchy

1. **Bright Pocket — recommended:** cream land, blue water, green parks, neutral warm buildings, restrained warm primary roads, and the strongest tomato Journey Line.
2. **Printed Pocket:** mineral land/buildings, muted pastel water/green, dimensional shade, and purple discovery signal.
3. **Street Pocket:** neutral building mass with purple, pink, and tomato reserved for discovery/event moments.

All three use a pitched z15–15.5 city model, softened horizon, dynamic Standard lighting, detailed buildings, trees, landmarks, and facades. Terrain remains off because it adds little value in central Vilnius. Discovery and journey data must remain more saturated than the basemap; do not color ordinary buildings pink or purple.

### Journey and Beacon states

The tomato Journey Line is a real GeoJSON `LineString` through four audited stops, with a paper casing. It is an authored story connector, not pedestrian navigation or a travel-time claim. Numbered Route Stops are distinct from general recommendations and remain compact.

The Route Stop family now covers general, selected, journey, fictional event, community, and visited/found states. Category color supports the distinction but shape, numbering, poster bars, fill, and accessible copy prevent color-only meaning. Selected MO keeps 45% desktop / 46% mobile live map context and adds exact-place photography, FOUND, verified address/source, why-it-matches, and onward-stop information.

Fictional event posters are explicitly marked **NOT LIVE EVENTS** and bind only to verified host coordinates. Choosing a poster reframes the same persistent map and changes the host Beacon to a square poster form. No event fixture enters product data.

## Stage 3.9 Production Explore propagation

Bright Pocket is accepted and now defines the real `/explore` world. Desktop uses `[25.2837, 54.6848]`, z15.1, p64, b−28; mobile uses the same center with z15.45, p60, b−26. Mapbox Standard keeps detailed buildings, trees, landmarks, facades, dynamic light, and terrain off. Browse exposes eight ranked, verified, exact-media Beacons. Journey lowers general recommendations, emphasizes the next numbered Route Stop, and draws the authored tomato connector without suggesting directions.

The daylight contrast refinement is deliberately bounded. Buildings changed from `#D8CEBB` to `#CFC2AD`; roads `#FAF5E9` → `#F8F0DF`; commercial `#E6D8D0` → `#DDD0C6`; education `#DED9E5` → `#D5CFE0`; medical `#E4D4CE` → `#DCC9C2`; industrial `#D8D0C3` → `#CCC2B2`. Day fog changed from `#DFE8E5` to `#D6E0DC`, high fog from `#F5EADB` to `#F3E5D4`, space from `#D6E4E7` to `#CFDEE1`, horizon blend from `0.14` to `0.10`, and fog range from `[0.62, 4.8]` to `[0.72, 5.1]`. The atmosphere top wash decreased from 18% to 10%; edge vignette increased from 7% to 10%.

Browse keeps the map dominant with a compact horizontal lens strip and one Journey invitation. Selection overlaps exact-place photography onto the world while retaining 46% desktop and at least 34% mobile map context. Journey adds a semantic ordered stop list and user-driven FOUND state. At 390×844 and 320px, controls scroll within their own rails rather than widening the page. The semantic list, visible focus, 52px mobile Beacons, and reduced-motion camera duration preserve non-gesture access.

## Stage 4 mobile interaction system

The map is the spatial canvas; the rail is a native horizontal snap strip; the sheet handle is the only vertical gesture surface; and detail content keeps normal vertical scrolling only when fully open. This prevents pan, swipe, and scroll from competing. Lenses, location, rail arrows, sheet handle, selected-place actions, and Journey controls all have 44px minimum controls and keyboard equivalents.

The sheet has three deliberate states: **Peek** preserves map context and identity, **Partial** adds image and decision context, and **Full** opens factual detail. The handle cycles them by keyboard and accepts a vertical pointer drag; it never reports or persists an arbitrary pixel position. Motion is a short camera reframe or CSS transition only; reduced motion uses instant rail/sheet changes and a zero-duration map reframe. In landscape phone view (up to 900px wide and 520px tall), the same mobile layers stay active rather than switching to desktop chrome.

## Stage 9 media and Save additions

The historical exact-photo gate above is superseded by D-028. The world, camera, Beacon
system and sheet layout are unchanged. Eighteen approved records use a pale-paper field
note: category typography, neighborhood, coordinates, address and an explicit no-photo
label. It contains no placeholder photograph or decorative gradient. Exact images retain
visible source/credit/license; contextual specimens explicitly say they are not this place.

Save uses one restrained text action with pressed, pending and retry semantics, not a
second permanent control bar. Rail/list Saved labels reflect the same private state.
Standalone canonical details and the Saved account list retain editorial hierarchy and
intentional empty/failure states. Review evidence is indexed in `STAGE_9_REPORT.md`.
