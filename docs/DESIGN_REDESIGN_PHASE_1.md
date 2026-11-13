# Post-V1 Visual Redesign — Phase 1

**Status:** Design-direction recommendation for product-owner approval  
**Date:** 2026-09-11  
**Scope:** Presentation, interaction, and public information architecture only. No production implementation, domain change, ranking change, or Phase 2 work is authorized by this document.

## DESIGN DIRECTOR RECOMMENDATION

Adopt **The Vilnius Field Ledger** as the single post-V1 art direction. This is an internal direction name, not a proposed product rename. Near / Elsewhere should feel like an independent city edition: the order and provenance of an archive, interrupted by one vivid route-like **life line** that invites movement through Vilnius.

The recognizable system is:

- a large, unmistakable Near / Elsewhere wordmark and a bound **contents spine** instead of a dashboard header;
- a paper-and-soot editorial field with one civic-tomato accent, documentary imagery, numbered folio rows, and visible source records;
- an Explore Index that contains quick lenses, honest categories, editorial editions, and search without placing dozens of chips over the map;
- the existing physical 3D Vilnius map, made calmer and connected to the rest of the product by numbered register Beacons and the life line;
- a **Viva La Vida pull-tab** as the signature entry object and an **archive sleeve/contact sheet** as the collection object;
- expressive landing, contribution, and onboarding moments; restrained place, event, auth, account, and moderation surfaces.

Build the Phase 2 review prototype with real Vilnius content and native CSS/browser capabilities. Do not add an animation library, decorative WebGL, fake taxonomy, or production-route changes. Product-owner approval is required before Phase 2 and before any production propagation.

## 1. Current-product visual audit

### Inspection basis

The audit covered the live local routes and responsive states at desktop, 390 × 844, and 320 × 720, plus the implemented design-review routes and source contracts for authenticated or dependency-bound states. The root route currently redirects to Explore, so the product has no true brand landing. A direct public collection request could not load while local Supabase was unavailable; its design-review specimen, component source, loading, absence, and failure states were inspected instead.

| Surface | What works | Visual problem and Phase 1 direction |
| --- | --- | --- |
| Home | Direct access to discovery avoids ceremony. | A redirect cannot establish a cultural product. Add a real editorial threshold in Phase 2 review only. |
| Explore / Mapbox | The high-angle Mapbox Standard city, one persistent canvas, deep camera, real Beacons, authored Journey, and semantic list are the strongest product assets. | Generic floating pills, a conventional top-right account capsule, a promotional journey button, and category colors make the world resemble a styled map startup. Keep the world; replace the chrome. |
| Discovery lenses | Eight lenses are understandable, quick, and tied to real ranking behavior. | A horizontal pill strip reads as the complete product and makes discovery feel shallow. Move lenses inside a layered Explore Index; keep only the active lens and entry affordance on the map. |
| Discovery rail | Photography, reasons, and direct selection make ranking legible. | The stacked carousel, locate control, identity, lenses, journey CTA, and issue control compete on mobile. Recompose as a numbered folio strip with one primary action per zone. |
| Selected discovery | Exact-place credit, explicit field-note treatment, why-it-fits explanation, traits, Back behavior, and save/report utilities are trustworthy. | The rotated FOUND stamp, colorful rules, rounded buttons, sticky reporter, and dense lower controls combine several unrelated visual ideas. Retain the content contract and simplify to ledger hierarchy plus one register mark. |
| Durable detail | Clear source links and a stable URL make the place an object rather than a transient pin. | It looks like a quiet generic editorial template and does not visibly belong to the map, collection, or route system. Carry the spine, folio number, and life-line origin across the transition. |
| List browsing | The current full-screen list with large typographic rows is the closest existing surface to the desired cultural index. | It only represents the current result set; it lacks a city-wide index/search hierarchy, stable preview logic, and global navigation. Evolve it rather than inventing a card directory. |
| Onboarding | Meaningful photo choices, skippability, and transparent preference language are strong. | Oversized fashion serif, card-like answer blocks, and a stage-specific composition feel separate from Explore. Recast as numbered field prompts using the same type and register system. |
| Auth | Quiet split layout, short forms, and clear actions appropriately reduce intensity. | The giant serif statement is a familiar editorial-site cliché. Use a restrained wordmark fragment, life-line edge, and strong functional labels. |
| Account / Saved | Saved remains calm and useful; exact-photo and field-note states are honest. | Long form sections and rounded containers feel like ordinary account software. Saved has no ownable archive object or index rhythm. |
| Collections | Ordered membership and editorial provenance are clear. | Public collection is a linear serif list; management is a long administrative form. Neither gives a collection a recognizable physical identity. |
| Routes / Journey | The three-part route composition and author-controlled stop order create a real spatial story. | It uses a different editorial system, overuses Instrument Serif, and can look like a one-off campaign page. The life line should be the shared route primitive. |
| Events | Dates, time zone, status, organizer, and source remain factual. | Large empty cream areas and generic detail rows lack urgency and scan value. Use a time-led ledger, not decorative cards. |
| Contribution / correction / review / report | The workflows ask for bounded, auditable information and protect community semantics. | The visual language is a series of forms and rounded panels. New-place contribution should become guided; corrections, reviews, and reports should remain quieter and task-specific. |
| Moderator UI | Functional states and explicit decisions suit high-risk work. | It feels like a separate admin product. Apply shared typography, rules, status syntax, and spacing, but no theatrical objects or motion. |

### Cross-product diagnosis

**What works:** the actual Vilnius world; documentary media and credits; intentional no-photo honesty; visible ranking reasons; the semantic list; native Back restoration; one-handed sheets; authored route order; factual event/community language.

**What feels generic:** floating white containers, pill navigation, rounded primary buttons, form cards, account grids, default error boxes, and a header that could belong to any startup.

**What feels AI-generated:** giant Instrument Serif headlines used as an automatic signal for “editorial”; tiny eyebrows; rotated stamps; tape, scrapbook, poster, sticker, gradient, and 3D-map motifs appearing together; rainbow categories; and different trendy grammars per feature.

**What is too safe:** no landing threshold, no confident public index, a navigation limited to Explore/Saved/account, and expressive ideas confined to review routes.

**What is too busy:** mobile Explore. At 390 px it stacks identity, account, lenses, location, journey, rail, reporter, and sheet controls. At 320 px the reporter and sticky controls consume critical content space and optional facts disappear too abruptly.

**What is too empty:** auth, event, error, and some account views use large blank cream fields without an intentional structural purpose.

**What feels like another product:** community/moderation forms, map scrapbook styling, and serif story pages have different type, containers, colors, and interaction rhythms.

**Remove:** generic pill fields as the default shape; rainbow feature coding; floating journey promotion; decorative tape/stamps; universal giant serif; repeated rounded cards; redundant map chrome; decoration that has no content or interaction meaning.

**Retain:** Mapbox Standard and its persistent lifecycle; the Journey connector; real photography and provenance; field notes; why-it-fits copy; numbered stops; list mode; responsive sheets; 44 px targets; semantic alternatives; clear failure states.

## 2. Master design thesis

**Near / Elsewhere is a city field ledger that becomes alive when a person enters it.** Its base layer is an ordered cultural record: paper, rules, folio numbers, documentary photographs, precise names, sources, and generous typographic intervals. Its expressive layer is one civic-tomato life line that can pull, connect, point, register, and trace—but never decorate without meaning.

Google Maps starts with utility, Tripadvisor with inventory and ratings, Airbnb with purchasable cards, and Atlas Obscura with editorial curiosities. Near / Elsewhere starts with a composed point of view, explains why each place belongs to the person, shows who or what supports the record, and lets the city remain the dominant spatial object.

The defining tension is **institutional order × street-level impulse**:

- the archive grid, source record, and body copy stay quiet;
- the wordmark, Viva entry, active index row, selected Beacon, and route line may break or cross the grid once;
- photography is evidence, not mood-board filler;
- typography carries identity and scanning, not faux luxury;
- the map is the living spatial edition, not a background hero;
- motion reveals a relationship or state change, then stops.

### Visual intensity

| Intensity | Surfaces | Rule |
| --- | --- | --- |
| 5 / 5 | Home | One decisive typographic composition, one image tension, one Viva object. No feature-card sequel. |
| 4 / 5 | Contribution, onboarding | Strong progression and image/answer transformations; one question or decision dominates. |
| 3.5 / 5 | Explore, city places index | Immersive or typographic, but operational controls remain immediately understandable. |
| 3 / 5 | Detail, collection, route | Evidence and narrative lead; tactile objects appear only when they encode structure. |
| 2.5 / 5 | Events | Date and availability create rhythm; decoration is secondary. |
| 2 / 5 | Auth, account, Saved | Calm, direct, and clearly branded by type, rules, and the spine—not spectacle. |
| 1 / 5 | Moderator and high-risk corrections/reports | Dense, explicit, stable, and unsurprising. |

## 3. Reference hierarchy

References are assigned jobs; they are not ingredients to blend everywhere.

| Authority | Reference | Owns | Does not own |
| --- | --- | --- | --- |
| Primary | [DB Union Awards](https://db-union-awards.webflow.io/) | Landing tension, scale, asymmetry, compositional navigation, first-impression confidence | Product taxonomy, map controls, form behavior, or its exact brutalist identity |
| Primary by surface | [Huyml](https://huyml.co/) | Places-index rhythm, stable image relationship, numbering, metadata, whitespace | Product brand, sideways portfolio behavior, or faint inactive text |
| Primary by workflow | [Mecha](https://mecha-xyz.webflow.io/) | Contribution pacing, chapter progression, one meaningful prompt at a time | Robotics aesthetic, metrics, or scroll hijacking |
| Primary by object | [AREA](https://www.area.tech/) | Recognizable collection object, archival shelf feeling, minimal presentation | Literal computer folders, rainbow object families, or luminous WebGL sculpture |
| Research source only | [Recent.design](https://recent.design/websites) | Finding targeted references for unresolved problems | A component library or permission to collect trends |
| Supporting | Additional references below | Specific archive, event, form, motion, and provenance patterns | Master art direction |

## 4. Detailed analysis of supplied references

### DB Union Awards

The site earns attention through a giant condensed word, a circular moving image integrated into the letterform, asymmetric credits, and a persistent right-edge navigation that is part of the composition. Its About state keeps the edge navigation while a large statement and diagonal color intervention shift the page. The useful lesson is not “use condensed black type”; it is that brand, navigation, image, and whitespace can form one visual sentence instead of a hero plus controls.

Apply that confidence to the Near / Elsewhere wordmark, contents spine, and one deliberate Vilnius image crop. Do not copy the UNION letter construction, circle video, laurels, acid bands, all-uppercase brutalism, or festival tone.

### Huyml

Huyml treats an archive as typography first: stable edge metadata, a large item count, one active image, and a project list whose rhythm does more work than containers. Its project archive adds a search field and ruled metadata table. The screen feels authored because the hierarchy is strict and the empty space has alignment logic.

Translate this into the Vilnius places index: large place rows, folio numbers, neighborhood/category/reason metadata, a stable desktop preview, and direct detail transitions. Do not copy horizontal canvas navigation, portfolio credits, low-contrast inactive entries, or hover-only access.

### Mecha

Mecha uses a fixed chapter rail, huge chapter labels, thin rules, and deliberate scroll pacing. One section owns attention while metadata and evidence appear in a consistent grid. This gives the contribution flow a useful sequence model: orient, ask one thing, show its consequence, then continue.

Use chapter progress and spatial continuity for “Suggest a place.” Do not copy its robotics language, financial metrics, tiny gray text, magenta edge CTA, or any scroll behavior that prevents native keyboard and browser navigation.

### AREA

AREA makes Projects a collection of recognizable objects rather than cards. The colored folder silhouettes are immediately readable, widely spaced, and treated as primary content. This validates object identity and restraint.

Near / Elsewhere needs a different object: an archive sleeve with a tab and contact-sheet evidence. Do not reproduce operating-system folder silhouettes, one rainbow color per project, skeuomorphic shadows, or the glowing hero artifact.

### Recent.design

Recent.design is useful because it labels and curates current editorial, art, photography, and architecture sites, and states a quality-over-quantity purpose. Its own pill filters and screenshot grid are not the design target. Every retained reference below has a named product application and a “do not copy” boundary.

## 5. Additional researched references

| URL | Exact feature worth studying | Product application and fit | Do not copy |
| --- | --- | --- | --- |
| [Schemas of Uncertainty](https://schemasofuncertainty.com/) | Numbered editorial columns in which text itself creates visual rhythm | Places Index folio structure and typographic scanning; content, not boxes, makes the page | Distorted bodies, tiny text, horizontal reading, or illegible experimentation |
| [Stripe Press](https://press.stripe.com/) | Physical book spines act as archive navigation | Collection-object confidence and the idea that an item can be recognized before it opens | Dark branded world, 3D piles, book metaphor, WebGL, or scroll-only control |
| [Snog Productions](https://www.snogproductions.com/) | A very large ownable wordmark gives way to a crisp red-rule project table grouped by year | Separates expressive Home from a calm, fast Places Index; supports metadata-led rows | All-red production-agency styling, industry taxonomy, and compressed uppercase copy |
| [Public Work](https://public.work/) | Search-led visual archive with query suggestions, similarity exploration, and explicit source institutions | Search should reveal evidence-rich records and provenance, not travel SEO results | Floating pill bars, anonymous masonry as the place index, or similarity claims without product data |
| [Canadian Centre for Architecture](https://www.cca.qc.ca/en/) | Persistent nested contents, long-form city material, captioned evidence, and a saved Folder utility | Institutional confidence for direct details, source captions, and a contents hierarchy across cultural material | Dense institutional menus, full-screen text over every photograph, or the literal Folder label |
| [UNLIRICE](https://unlirice.ooo/) | A single oversized identity is disrupted by a few irregular image apertures and graphic lines | Permission for Home to break the ledger grid once and make the product name unmistakable | Scattered collage on utility screens, cursor games, floating crops, or ambiguous navigation |
| [Walker Art Center calendar](https://www.walkerart.org/calendar) | Date-led rows with title, type, time, access/status, and direct action | Events should scan as a cultural timetable with structured availability rather than cards | Museum masthead, ticketing language, generic dropdown styling, or green as a status without text |
| [GOV.UK form structure](https://www.gov.uk/service-manual/design/form-structure) | One thing per page, a reason for every question, branching, recovery, and consistent prompt rhythm | Contribution becomes guided without sacrificing accessibility, mobile clarity, or error recovery | Government visual styling, unnecessary page loads, or splitting tightly related fields blindly |

The first four references were found through targeted Recent.design categories; the others close product-specific gaps in provenance, expressive restraint, events, and progressive forms.

## 6. Public information architecture

The public structure should make the breadth of the product visible without exposing internal workflows.

- **Home** — the brand threshold and direct entry to Vilnius.
- **Explore** — the live map, current recommendation context, and selected place.
- **Places** — the full Vilnius cultural index and search surface.
- **Collections** — editorial and member collections that are actually public to the viewer.
- **Routes** — authored spatial stories, including Four versions of Vilnius.
- **Events** — approved, factual event instances.
- **Contribute** — entry to Suggest a place; signed-out users receive the existing identity boundary.
- **Saved** — viewer utility, visible as a utility rather than a public-content chapter.
- **Account** — identity, onboarding/preferences, and settings.

Direct discovery, collection, route, and event URLs keep their existing durable semantics. Moderator routes, review queues, correction internals, and draft member content never appear in public navigation. Anonymous Explore remains open. No production URL is renamed during Phase 1 or Phase 2 review.

The conceptual order on the spine is **Explore → Places → Collections → Routes → Events → Contribute**, with Saved and Account separated below a rule. Home is reached through the wordmark. This preserves world → discovery → why it matches → community context → utilities.

## 7. Navigation system

### Recommended: the bound contents spine

On desktop, a 80 px vertical spine is attached to the left viewport edge. Near / Elsewhere is set vertically or in a compact two-line lockup at its head. Chapter names are horizontal when the spine opens to 248–288 px and abbreviated by number plus short label when closed. It is a **book binding**, not a dashboard sidebar: paper background, one hairline boundary, no icon tiles, no container around each item.

- **Home:** spine is visually open and participates in the composition.
- **Explore:** it closes to 56–64 px so the map remains dominant; the active chapter is a tomato register tab crossing the hairline.
- **Index and story pages:** 80 px resting width; opening overlays or pushes only when space exceeds 1280 px.
- **Scroll:** fixed at the viewport edge; page content scrolls normally. Opening the contents does not hijack scroll.
- **Active state:** number, label, and a 4 px tomato register mark; also use aria-current.
- **Direct detail:** the spine identifies the parent chapter and provides Back to Explore/Places without replacing browser Back.
- **Signed-out state:** utility reads Sign in. Signed-in state reads Saved and Account; no avatar-only ambiguity.

On mobile, the spine becomes a 56 px top masthead with the wordmark and a rectangular **INDEX** pull-tab. It opens a full-screen, normal-scrolling contents sheet. Focus moves to its heading, remains contained, Escape/back closes it, and focus returns to the trigger. The active chapter is written in full. Do not create a bottom nav: it would collide with Explore sheets and contribution actions.

## 8. Exploration-system architecture

Exploration is layered by decision depth, not flattened into filter chips.

| Layer | Purpose | Initial content | Presentation |
| --- | --- | --- | --- |
| 1 — Quick lenses | Immediate recommendation posture | For You, Strange, Quiet, Outside, Tonight, Culture, Active; Surprise is a deliberate “draw again” action rather than a persistent filter | First page of Explore Index; current selection remains visible as one map edge label |
| 2 — Explore by | Stable, inspectable facets already supported by canonical category or validated trait data | Art, Culture, History, Nature, Viewpoints, Walks, Food, Architecture, Outdoors, Quiet, Experimental | Alphabetic/curated index with result count and short definition; selecting enters Places/list or updates Explore with a reversible URL state |
| 3 — Editions | Situational or editorial entrances that may combine place IDs, context, and authored rationale | Begin only with explicitly curated sets that can cite their membership and observation date | Dated edition rows with author/provenance, not “smart” filters |

The Explore Index can grow to hundreds of entrances because only one level is open at a time. Every selection must expose its type: **Lens**, **Category/trait**, or **Editorial edition**. Ranking reasons remain traceable, and vilnius-rank-v1.1 is not changed.

### Data-honesty boundary

These concepts require new structured data, a documented editorial set, or both before becoming interactive: coffee and markets as distinct place types; music and shops; numeric price bands such as Under €10; opening hours and after-midnight/Sunday-morning claims; weather/rain suitability; duration such as 45 minutes; relationship or parent suitability; popularity claims such as “places nobody knows”; and value claims such as “worth crossing town for.”

“Hidden courtyards,” “Brutalist Vilnius,” “Photo walk,” “First date,” and similar ideas may first appear only as dated editorial editions with explicit selected place IDs and a human rationale. Labels must never imply live opening, consensus, price, or popularity that the repository does not hold.

## 9. Search concept

Search belongs inside the Explore Index and the Places page, not as a permanent giant bar over the map.

- The trigger reads **Find a place, area, or way in**. Desktop also displays the optional / shortcut when focus is not in an editable field; Cmd/Ctrl+K may be a secondary shortcut, never the only entrance.
- Desktop opens the contents sheet with search focused at the top. Results are grouped as Places, Neighborhoods, Categories/traits, and Editorial editions. Groups that have no real repository do not appear.
- Mobile opens a full-screen search state from INDEX or Places. The keyboard does not cover the active result; result rows remain at least 44 px high.
- Query matching starts with names, neighborhoods, supported categories, and validated traits. It does not perform semantic/AI search, invent synonyms, or add embeddings.
- Result count changes are announced politely; arrow keys are optional enhancement after the native input and links work normally. Escape clears or closes in a predictable order.
- A desktop focus/hover result may update one stable image pane. Mobile tap first expands evidence or goes directly to the record based on the row action; no hover dependency.

## 10. Typography

### Recommendation

Use **Familjen Grotesk** for identity, navigation, display, index rows, and strong numerals; retain **Manrope** for body, UI, forms, captions, and dense operational text; reduce **Instrument Serif** to rare authored field-note quotations or a single italic annotation. Two sans families are intentional: Familjen has visible ink traps and sturdy forms for identity, while Manrope recedes during reading and control use.

Familjen Grotesk and Manrope are variable OFL families with Latin Extended coverage. Phase 2 should self-host only required WOFF2 subsets/weights and visually test Lithuanian diacritics in names such as Žvėrynas, Lukiškės, Pūčkoriai, and Užupis. Instrument Serif is also OFL but should stop carrying every page title.

| Role | Desktop | Mobile | Rules |
| --- | --- | --- | --- |
| Home wordmark | clamp(7.5rem, 15vw, 14rem), 600–700, tight line-height | 3.25–5rem at 390; 2.75–4rem at 320 | Break by meaning, never shrink to one unreadable line |
| City/page display | 4–7rem | 2.5–4rem | Grotesk; sentence case or authored case, not automatic uppercase |
| Places rows | 2.25–4rem | 1.75–2.4rem | Real names wrap; folio and metadata keep alignment |
| Section heading | 1.75–3rem | 1.5–2rem | Short, direct, no decorative eyebrow required |
| Body | 17–20 px / 1.5–1.65 | 16–18 px / 1.5–1.6 | 45–72 characters on reading pages |
| UI / metadata | 14–16 px | 14–16 px | Never rely on 10–11 px fashion captions |
| Time / folio | 16–28 px, tabular figures | 15–22 px | Use font-variant-numeric: tabular-nums |

Do not use monospace as a general editorial accent. Use it only if a real coordinate, identifier, or machine value benefits from fixed width.

## 11. Color

The current paper/ink base is useful; the current sky, tomato, sun, grass, purple, and pink feature rainbow is not. Adopt one expressive accent and reserve secondary hues for semantics.

| Token | Value | Use |
| --- | --- | --- |
| Ledger paper | #F3EBDD | Primary page field and sheet background |
| Evidence white | #FFFDF8 | Small reading panels or photo-caption ground, not floating cards |
| Soot | #171713 | Main type, rules, icons; 15.18:1 on paper |
| Civic tomato | #B83A2B | Primary actions, active register, life line; 4.82:1 with paper in either direction |
| River blue | #2F6F91 | Location/information semantics; 4.66:1 on paper |
| Linden green | #4F6F4A | Confirmed/success semantics with text label; 4.79:1 on paper |
| Archive violet | #62498B | Community/provenance semantics only; 6.23:1 on paper |
| Quiet ink | #64615A | Secondary text; 5.22:1 on paper |
| Hairline | #B8AF9F | Dividers and non-text structure only |
| Map life line | #E7563C | Large non-text geographic connector only; pair labels with soot/paper |

Photography keeps natural color. Map category identity uses shape/number/text, not a rainbow pin system. Error, warning, success, event status, and moderation state always include words/icons; hue alone is never the contract. No alternate palette is recommended: a second mood would weaken recognition.

## 12. Grid and spacing

### Desktop

- Reserve 80 px for the closed spine; Explore may collapse it to 56–64 px.
- Use a 12-column content grid with 24 px gutters and 32–64 px outside margins depending on viewport.
- Editorial content maxes at 1440 px; the map remains full available width; reading copy maxes at 680–760 px.
- Places Index and event ledgers span the grid. Metadata columns hold 160–240 px before the name column yields.
- Base rhythm is 8 px. Use 16/24 within units, 40/64 between groups, and 96/144 only for intentional chapter changes.

### Mobile

- At 390 px: 16 px margins, four columns, 12 px gutters, 56 px masthead.
- At 320 px: 12 px margins, four columns, 8 px gutters, 52 px masthead. Remove optional decoration before reducing type below legibility.
- Keep primary touch targets at least 44 × 44 px and 8 px apart where possible.
- Sticky bottom actions reserve safe-area padding and must not overlap report/correction controls.

### Media and objects

Use 3:2 for index evidence, 4:5 for a dominant place portrait, 16:9 for route/map context, and 1:1 only for contact-sheet cells. Collection sleeves are sized by a stable aspect ratio, not their title length. Test names at least as long as “Bastion of the Vilnius Defensive Wall” and descriptions at current repository maxima.

## 13. Imagery

Photography is a record of a place, not an aspirational travel advertisement.

- Prefer daylight or truthful ambient light, observable architecture/activity, and exact-place framing. Avoid staged travelers, saturated tourism presets, drone spectacle without information, and anonymous “European old town” imagery.
- Home uses one dominant exact-place image and one smaller counter-image at most. Explore uses images in the rail/sheet, not as map wallpaper. Detail may let one 4:5 or wide evidence image dominate. Events use an image only when exact event/venue rights and provenance exist.
- Desktop Places uses one stable preview pane that updates on hover **and focus** after a short delay. The preview includes name, record number, and credit; it never chases the pointer.
- Mobile Places reveals a 3:2 image directly beneath the activated row or opens the detail. Do not download every full-resolution preview upfront.
- Photo credit sits on the image edge or immediately below it in 14 px minimum text, with source/license available from the record. A scrim may protect contrast but may not hide attribution.

### Evolving the no-photo treatment

Replace the current decorative green field-note panel with a **Field Record**: paper ground, record number, place name, neighborhood, category, one editorial sentence, coordinate/source status, and a small “No exact photograph in this edition” statement. It is deliberately typographic and visually equal in care to a photo, but never masquerades as an image. The same record grammar appears in index preview, detail, Saved, collection, and route contexts.

## 14. Map art direction

Keep the accepted Bright Pocket Mapbox Standard configuration, the persistent client island, audited camera, one map instance, adaptive low-detail tier, 15-second watchdog, and semantic list. The redesign changes framing and marks, not the map architecture.

### Recommended treatment

- **Frame:** the closed contents spine binds the map on the left. A quiet paper folio strip at the bottom/side replaces unrelated floating panels. The map still owns most of the viewport.
- **Beacons:** use a small soot ring and paper center with a two-digit folio number. Recommended items gain a tomato registration notch, not category color. Selected Beacon becomes a larger tomato disk with paper number and a short rectangular name flag. Focus and selected states are visually distinct.
- **Journey:** retain the geographic connector, using the brighter map-life-line token as a wide graphical stroke cased by paper/soot. Stops use ordered folio marks. Continue to label it as an authored connector, never routing.
- **Labels:** preserve Mapbox place labels; add only selected/recommended names needed for the product. Do not cover neighborhoods with editorial typography.
- **Controls:** align zoom/location/list/light controls to one edge rail. Use clear icons plus accessible names; avoid separate floating capsules.
- **Discovery:** show the active Lens/Edition as one register label. Opening INDEX moves focus to the exploration sheet; it does not destroy map state.
- **Selected state:** the camera and sheet keep current Back/history behavior. The life line appears to originate at the selected folio mark and terminates at the detail header.
- **Fallback:** the semantic result list and Field Records share the same visual hierarchy so a slow/failed map still feels intentional.

On 390 px, the initial sheet peeks at approximately 40–44% of viewport height and can settle at content and full positions. At 320 px, keep a smaller map glimpse but prioritize readable selected content and one sticky action row. The issue/reporter entry moves into the detail utility section rather than floating over core controls.

## 15. Component language

| Component | Visual and behavior rule |
| --- | --- |
| Primary action | Rectangular typographic action or edge tab with 0–6 px radius; paper on tomato or paper on soot. Arrow/verb explains outcome. |
| Secondary action | Underlined text, ruled row, or paper/soot outline. Never another filled pill beside the primary. |
| Navigation item | Number + word + active register mark. No icon tile or rounded container. |
| Folio row | Hairline-separated grid with number, name, neighborhood/category, reason/state, and direct arrow. Entire row may be a link with nested Save kept separate and labelled. |
| Evidence preview | Stable frame with exact image or Field Record, caption, and source. |
| Archive sleeve | Tabbed rectangular object with contact-sheet slit; opens to a semantic collection list. |
| Field Record | Typographic no-photo evidence state; explicit absence statement. |
| Metadata | Label/value pairs aligned by grid; natural sentence case; tabular figures for time/sequence. |
| Filter/state | Written selection within the index. Compact chips are allowed only for removable query tokens or factual status, not as the main navigation. |
| Form field | Visible label, short help text, rectangular control or strong bottom/outer rule, persistent error next to the field. |
| Progress | Numbered chapter rail and written “Step 2 of 6”; not a decorative progress blob. |
| Beacon | Numbered register mark with label on focus/selection and a list equivalent. |
| Sheet handle | The one justified rounded utility; large touch area, visible focus, and an equivalent expand/collapse button. |
| Alert/error | Full-width ruled band with heading, consequence, recovery action, and technical detail only when safe. |

Focus is a 3 px high-contrast outline with offset, never a faint shadow. Corners are mostly square so the few circular elements—map Beacons and registration holes—retain meaning.

## 16. Motion

Use one shared easing, cubic-bezier(0.22, 0.8, 0.2, 1), and five signature transitions:

1. **Viva pull:** 760 ms. The tab moves 32–56 px, the life line unspools across the threshold, and Home cuts into Explore. It is a click/keyboard action; dragging is optional enhancement.
2. **Index preview:** 180 ms in / 120 ms out after a 90 ms intent delay. The stable image crossfades and shifts no more than 8 px. Mobile uses expansion rather than hover.
3. **Archive sleeve:** 360 ms. The cover translates/hinges in 2D by 12–24 px and exposes the contact sheet; content remains in document order.
4. **Map selection:** retain the current measured 450–700 ms camera/sheet relationship. Beacon, folio row, sheet, and URL update as one action.
5. **Contribution chapter:** 300 ms. The outgoing prompt moves 12 px up and fades while the next enters; validation holds position and moves focus to the error summary/field.

Reduced motion removes spatial travel and line drawing: use a direct state change or opacity transition no longer than 120 ms. No autoplay loops, parallax, smooth-scroll replacement, loading theatre, or simultaneous background motion.

## 17. Desktop and mobile principles

Desktop may use asymmetry, stable side previews, spine expansion, and hover/focus relationships because there is room for persistent context. It must still work at 200% zoom and keyboard-only.

Mobile is recomposed:

- Home breaks the wordmark into two deliberate lines, uses one cropped image, and docks the Viva pull-tab above the safe area.
- INDEX is a full-screen contents/search surface, not a compressed vertical spine or bottom tab bar.
- Places is a single readable row stack; tap reveals evidence inline, Save remains separately operable, and metadata wraps below the name.
- Explore preserves the world at the top and uses three deliberate sheet positions. Only INDEX, locate, list, and the active discovery context remain persistent.
- Selected discovery places the title/reason above secondary utilities. Save and Continue are the only sticky actions; Report/correct lives in a labelled utility section.
- Archive sleeves appear one per row at 390 and as a simpler tabbed list object at 320.
- Contribution uses one prompt per viewport with native scrolling, a written step count, Back, Save/continue semantics, and no horizontal swipe requirement.

At 320 px, drop decorative crop overlap, vertical wordmark fragments, secondary metadata columns, and optional motion before reducing the 16 px body, 44 px controls, visible labels, source status, or Back behavior.

## 18. Accessibility and performance constraints

The art direction is accepted only if it preserves the released-quality foundation.

- Use semantic headings, lists, links, buttons, forms, and native document scroll. A map selection always has a list-row equivalent.
- The INDEX overlay must implement correct dialog behavior: named container, inert background, contained Tab order, Escape/close action, initial focus appropriate to its heading/search, and focus restoration.
- Every hover reveal also works on focus. Pointer drag, map position, color, and motion are never the only way to understand or activate a feature.
- Maintain at least 44 px product targets even though WCAG 2.2 minimum target guidance begins at 24 px; dense map points retain the equivalent semantic list.
- Use the verified contrast pairs in the palette, visible focus, textual statuses, meaningful alt text, and reading order independent of visual placement.
- Honor prefers-reduced-motion and data saving. Do not gate content behind transforms or animation completion.
- Preserve the Stage 12 baseline: Explore transferred about 748 KB of JavaScript; measured desktop LCP was about 548 ms with map readiness about 2.84 s, while constrained 390 px mobile measured about 2.93 s LCP, 368 ms INP, and about 5.28 s map readiness. The redesign may not add permanent decorative 3D, a second canvas, or broad hydration.
- Home should not initialize Mapbox. Entering Explore loads the existing map boundary; returning should follow current lifecycle tests rather than duplicating a scene.
- Phase 2 may add one subsetted variable display family, but must measure its WOFF2 payload and prevent layout shift. Index previews use responsive image sizes and load the current plus nearest likely item, not the full archive.
- Use CSS transitions/keyframes and, only where coordination materially helps, the browser Web Animations API. No global animation or smooth-scroll dependency is justified.

Accessibility review in Phase 2 must include keyboard traversal, screen-reader landmarks/dialog announcements, 200% zoom, forced-colors sanity, reduced motion, data-saver/low-tier map fallback, and real 1440, 390 × 844, and 320 px captures.

## 19. Viva La Vida concepts

All three concepts pair the phrase with the explicit instruction **Enter the city →**. Each is a real button/link in document order; the visual object never replaces its accessible name.

| Concept | Visual and interaction | Desktop / mobile | Accessibility | Difficulty / performance | Recommendation |
| --- | --- | --- | --- | --- | --- |
| **A — Pull the life line** | A tomato paper/metal tab protrudes from the page edge. VIVA LA VIDA is printed along its length; Enter the city → sits beside the grip. Click, Enter, or Space pulls the tab 32–56 px and releases the life line into Explore. Pointer drag mirrors the action but is optional. | Desktop docks at the lower-right composition edge and crosses one image/grid boundary. Mobile becomes a full-width bottom-edge tab above the safe area; a short pull is decorative after activation, never required. | Native link or button; full label “Viva La Vida — enter the Vilnius discovery map.” Visible focus follows the tab silhouette. Reduced motion cuts directly to Explore. | Medium CSS/WAAPI coordination; low payload and low runtime risk. Route transition must not wait for animation failure. | **Recommended.** It turns the shared life line into a useful, memorable entrance without a travel cliché or novel input requirement. |
| **B — Civic registration dial** | A large paper-and-soot circular register sits partly outside the frame. Rotating/clicking it aligns VIVA LA VIDA with Enter the city, then opens Explore. Tick marks echo map folio numbers. | Desktop can occupy a generous empty quadrant. Mobile reduces to a half-dial at the bottom edge with a tap action. | Must expose a simple button, not a slider with invented values. Keyboard activation rotates once. Written instruction remains visible. | Medium-high interaction and responsive geometry; low network cost but more testing and visual ambiguity. | Keep as a reserve prototype only. It is ownable but the circular form competes with Beacons and can resemble a decorative knob. |
| **C — Departure strip** | A wide perforated editorial strip crosses the wordmark/image: VIVA LA VIDA on the retained half, Enter the city → on the tear-off end. Activation separates the strip and reveals the map beneath/next. | Desktop spans 4–6 columns. Mobile becomes a two-line ticket above the fold with a clear arrow. | The whole strip is one link; perforation is decorative. No drag or tearing gesture required. Reduced motion uses a direct cut. | Low-medium CSS; low performance risk. Care is needed so text remains readable while wrapping. | Strong but not chosen. A ticket is understandable, yet it leans toward familiar travel branding and makes every future re-entry feel like departure. |

**Decision:** carry Concept A into Phase 2. Prototype B only if the pull-tab fails owner testing; do not build all three.

## 20. Collection and folder-object concepts

| Concept | Visual and interaction | Desktop / mobile | Accessibility | Difficulty / performance | Recommendation |
| --- | --- | --- | --- | --- | --- |
| **A — Archive sleeve + contact sheet** | A rectangular paper sleeve has one tomato/soot tab, collection folio, title, curator, count, and a narrow slit revealing 2–4 evidence frames or Field Records. Opening slides the sleeve 16–24 px and exposes the ordered semantic list. | Desktop collections can form a sparse two-column archive; a selected sleeve expands in place or enters detail. At 390 one sleeve spans the width. At 320 the slit reduces to one image/record and the title never rotates. | Sleeve title is a normal link/button; preview images are nonessential if the text list is present. Expansion state is announced with aria-expanded; no contents are hidden from reading order merely by transforms. | Medium CSS/layout; low network risk if previews use current thumbnails and lazy loading. Repetition remains calm because color is not unique per item. | **Recommended.** It connects evidence, order, and physical archive identity without copying a computer folder. |
| **B — Folded map envelope** | A shallow map-fold diagram forms the cover; a route or collection title is printed across folds and opening reveals a place strip. | Desktop looks strong for one featured route/collection. Mobile collapses to a rectangular accordion with two folds. | Each fold cannot be a separate mystery target. Use one labelled disclosure plus direct Open collection link. | Medium-high responsive/motion work; low payload. Repeated fold lines become noisy and can imply geographic data where none exists. | Use only for authored routes, not the universal collection object. It is spatially meaningful there but misleading for Saved or non-route sets. |
| **C — Tabbed field dossier** | A flat ruled cover with an offset chapter tab, typed title, provenance stamp, and ordered contents below. Activation lifts the cover or enters detail. | Scales cleanly from a desktop shelf/list to a 320 px stack. | Straightforward article/link semantics and visible text; no motion dependency. | Low implementation and performance risk. | Viable fallback. It is highly usable but too close to a well-designed card/file unless the contact-sheet slit supplies distinctiveness. |

**Decision:** use Concept A as the product collection object. Borrow the folded-map cover only for Routes, and use the simpler dossier grammar for dense management views.

## 21. Exploration-interaction concepts

| Concept | Visual and interaction | Desktop / mobile | Accessibility | Difficulty / performance | Recommendation |
| --- | --- | --- | --- | --- | --- |
| **A — Explore Index / contents sheet** | Opening INDEX expands the bound spine into a full-height editorial contents sheet. Search sits first, then Quick lenses, Explore by, and dated Editions. Only one level expands. Selecting an entry updates a written query register and moves to map/list results. | Desktop sheet is 420–560 px with an optional stable evidence preview; map remains visible but inert while modal. On Places it may be non-modal and share the grid. Mobile is a full-screen normal-scroll page with sticky search/back and no background map interaction. | Named dialog when overlaid; focus containment/restoration; semantic headings/lists; Escape and visible Close; aria-expanded for levels; result counts announced. All entries are ordinary links/buttons and have URL states. | Medium. Custom CSS and existing router state are sufficient. Search must be scoped to real repository fields. Low payload if results are server/data driven. | **Recommended.** It makes breadth legible, scales without chip clutter, and unifies navigation, taxonomy, and search. |
| **B — City deck / query composer** | A sequence of large cards asks “What kind of time do you have?” then “What should it feel like?” and builds a written discovery sentence before showing results. | Desktop uses a 2-column prompt/evidence deck. Mobile is one card per viewport with Back and a visible summary. | Requires explicit labels, normal buttons, complete keyboard order, and a non-wizard list alternative. | High state complexity and substantial data-model pressure. Low graphics cost, but easy to invent combinations the ranking/data cannot support. | Do not lead with this. It may later become a bounded editorial “Make me a journey” flow after data and research justify the questions. |

**Decision:** carry only the Explore Index into Phase 2. It should demonstrate all three levels but activate only data-supported entries.

## 22. Navigation alternatives

The mechanism is resolved enough to recommend one option, but Phase 2 should compare its responsive behavior against one bounded fallback rather than inventing a second site.

| Concept | Visual and interaction | Desktop / mobile | Accessibility | Difficulty / performance | Recommendation |
| --- | --- | --- | --- | --- | --- |
| **A — Bound contents spine** | Fixed paper binding with numbered chapters and a tomato active register. Opens into contents/search. It connects landing composition, map edge, and direct stories. | 80 px on editorial desktop, 56–64 px on map; 56 px mobile masthead with INDEX pull-tab and full-screen contents. | Written labels, aria-current, visible open/close, predictable focus, normal route links. | Medium CSS/responsive work; negligible runtime cost. Main risk is content-width pressure at tablet sizes. | **Recommended.** It provides persistent identity and public breadth without looking like admin navigation. |
| **B — Edge chapter tabs** | Individual rectangular labels protrude from the right or top edge like archive dividers. Selecting a tab changes chapter; More opens utilities. | Visually light on desktop but produces many edge targets. Mobile becomes a horizontal strip or More menu. | Full labels and large hit areas are possible, but order/overflow become difficult at zoom and 320 px. | Low-medium code, low payload, high responsive clutter risk. | Reject as primary. It scales poorly to eight destinations and resembles browser tabs; retain only the active register-tab detail inside the spine. |

## 23. Page blueprints

These blueprints define Phase 2 review intent, not production layouts.

### Home

- **Intensity and hierarchy:** 5/5. Near / Elsewhere is the first and largest object; “A field guide to Vilnius, matched to how you want to meet it” supplies concrete meaning; Viva is the primary entry.
- **Composition/type/imagery:** open spine + 12-column field; Familjen wordmark occupies roughly two-thirds of the first viewport; one exact-place 4:5 image intersects it and a smaller evidence crop counters it. No feature cards or generic footer CTA.
- **Controls/transition:** contents spine, Viva pull-tab, and one quiet “Browse the Vilnius index” link. Pulling Viva unspools the life line into Explore.
- **Desktop/mobile:** desktop uses asymmetry and wide empty tension. At 390 the wordmark breaks across 2–3 lines and one image sits between name and proposition. At 320 crop overlap disappears; Viva remains fully labelled above the safe area.

### Explore

- **Intensity and hierarchy:** 3.5/5. The physical Vilnius world is primary; active discovery context is secondary; global navigation is tertiary.
- **Composition/type/imagery:** persistent map bounded by the narrow spine and one folio strip/sheet. Familjen marks names/numbers; Manrope handles reasons and controls. Images appear only in the rail/sheet.
- **Controls/transition:** INDEX, locate, list, lighting if still justified, active lens/edition, and journey entry. Beacon/list selection coordinates camera, URL, folio, and sheet while preserving native history.
- **Desktop/mobile:** desktop rail uses a stable edge and no floating journey pill. Mobile keeps three sheet positions, one sticky action row, and removes the floating reporter. At 320 optional lighting labels collapse behind one accessible control, not icon-only ambiguity.

### City / Places Index

- **Intensity and hierarchy:** 3.5/5. “Vilnius” and the verified record count lead; search and current exploration context follow; rows are the main visual material.
- **Composition/type/imagery:** large Familjen place names in ruled folio rows with neighborhood, category, why/trait, and Save. One stable 3:2 preview occupies 4–5 desktop columns and includes credit/Field Record.
- **Controls/transition:** search, Explore Index, sort only if semantics are honest, Save, open detail, and return to map. Focus/hover preview crossfades; opening a place carries the folio number and image into detail without requiring a view-transition API.
- **Desktop/mobile:** desktop shows list plus preview. Mobile uses full-width rows and inline evidence on activation; 320 moves metadata under the name and preserves the record number and source state.

### Discovery Detail

- **Intensity and hierarchy:** 3/5. Name + one-sentence editorial claim, evidence, why it fits, practical/source facts, community context, then utilities.
- **Composition/type/imagery:** one 4:5 or wide exact image, or an equally composed Field Record. A tomato registration notch marks the selected record; the life line connects back to map context. No rotated FOUND stamp.
- **Controls/transition:** Back to Explore, open on map, Save, source links, add experience, correction, report. Community provenance stays explicit and lower-risk actions are not visually equal to Save.
- **Desktop/mobile:** desktop pairs evidence and reading column. Mobile places title/reason before utilities and uses one sticky Save/Continue row. At 320 sources and credits wrap normally; nothing overlays body text.

### Collection

- **Intensity and hierarchy:** 3/5. Archive sleeve identity, title, curator/provenance, description, ordered membership, then share/manage actions according to authorization.
- **Composition/type/imagery:** one large opened sleeve and contact strip on public detail; folio rows below. Member management uses the dossier grid rather than a theatrical shelf.
- **Controls/transition:** Open/close cover, Save places individually, move to map, and authorized reorder/edit/archive. Opening animation reveals already-semantic content and never blocks the URL.
- **Desktop/mobile:** two-column cover/contents on desktop; one-column sleeve then list at 390. At 320 use one evidence slit and a full written item count.

### Route

- **Intensity and hierarchy:** 3/5. Route title and authored premise lead; ordered stops and map relationship share attention; estimate labels remain explicitly editorial.
- **Composition/type/imagery:** folded-map cover may introduce the route, followed by a straight editorial life line linking folio stops. Use the existing map and exact stop evidence; do not imply road navigation.
- **Controls/transition:** select stop, open place, enter Journey in Explore, and Back. The active stop thickens the life line/register rather than recoloring the whole page.
- **Desktop/mobile:** desktop may use narrative, map/evidence, and stop index in three disciplined columns. Mobile alternates stop row and evidence; map remains one bounded panel. At 320 line and numbers remain, secondary estimates stack.

### Event

- **Intensity and hierarchy:** 2.5/5. Date/time and status lead, then title, venue, organizer/source, access facts, and description.
- **Composition/type/imagery:** ruled timetable rows for the index; direct detail uses a large tabular date block and restrained reading column. Images are optional evidence, never generic event mood.
- **Controls/transition:** date navigation, honest filters, open event, venue place link, source. Status always includes text and observation/publication timing where required.
- **Desktop/mobile:** metadata occupies clear columns on desktop. Mobile starts with date/time in a compact block and stacks venue/status before prose. No horizontal calendar required at 320.

### Contribution

- **Intensity and hierarchy:** 4/5. One meaningful prompt dominates; chapter number/context and answer consequences remain visible.
- **Composition/type/imagery:** Mecha-like chapter rail adapted to the ledger. Sequence: kind → location → why it matters → unusual qualities → evidence/source → review → submit. A growing dossier preview shows what the contribution will become.
- **Controls/transition:** labelled inputs, Back, Continue, Save/recovery only if supported, review/edit, submit. Use current validation/security contracts and branching; do not add fields merely for visual drama.
- **Desktop/mobile:** desktop has fixed chapter rail, prompt, and preview. Mobile uses one normal-scrolling prompt page with step count and sticky Continue. Errors focus and announce without animation. Corrections/reviews/reports keep quieter bounded forms.

### Onboarding

- **Intensity and hierarchy:** 4/5 at introduction, 3/5 during choices. Explain why questions affect discovery and retain Skip.
- **Composition/type/imagery:** numbered field prompts, one pair/choice set at a time, exact-place imagery only, and a restrained live “your city is taking shape” register. Familjen leads; Manrope explains preference semantics.
- **Controls/transition:** answer, change answer, Back, Skip, continue. Motion connects the selected evidence to the preference register; it does not gamify scoring.
- **Desktop/mobile:** desktop allows side-by-side evidence. Mobile stacks large 3:2 choices with labels outside images. At 320 one choice per row; no cropped label or hidden explanation.

### Auth

- **Intensity and hierarchy:** 2/5. Task title, short explanation, form, recovery/confirmation link, then return to public Explore.
- **Composition/type/imagery:** quiet paper field, a partial wordmark/life-line edge, and one compact form column. Remove the giant generic serif slogan and decorative split if it adds no orientation.
- **Controls/transition:** visible labels, password affordances, submit, recovery, confirmation, and Back. Authentication state messages use ruled alerts.
- **Desktop/mobile:** desktop may use a narrow 5-column form with intentional negative space. Mobile is one column with keyboard-safe actions; 320 maintains 16 px inputs and full error text.

### Account / Saved

- **Intensity and hierarchy:** 2/5. Saved records first when on Saved; otherwise identity/preferences, account actions, then manual deletion guidance.
- **Composition/type/imagery:** Saved uses folio rows plus exact evidence/Field Records. Account uses ruled sections, not rounded setting cards. Private status is written.
- **Controls/transition:** search Saved, open place, unsave with clear feedback, manage collections where supported, edit preferences, sign out. Destructive/account operations retain existing guarded semantics.
- **Desktop/mobile:** desktop provides a stable Saved preview and compact account column. Mobile uses full rows and explicit labels. At 320 controls stack; destructive actions remain separated from routine settings.

## 24. Forbidden design patterns

- Generic SaaS cards, dashboard sidebars, KPI tiles, and avatar-led app chrome.
- A giant hero followed by a Bento grid of features.
- Rounded rectangles and pill chips as the universal component shape.
- Glassmorphism, frosted map panels, random gradients, floating blobs, sparkles, and neon/cyber map treatments.
- Rainbow categories or a new color for every Lens, collection, route, or moderation state.
- Giant border radii on sheets, forms, image frames, and buttons simultaneously.
- Giant fashionable serif plus tiny uppercase/monospace metadata as shorthand for editorial design.
- Instrument Serif on every headline; Manrope on every surface without authored hierarchy.
- Tape, sticker, stamp, scrapbook, poster, and dossier motifs all used at once.
- Rotated FOUND labels, decorative coordinate strings, and registration marks that do not encode a state.
- White floating map capsules scattered across every edge.
- A journey CTA that competes with the selected place or implies turn-by-turn routing.
- Place cards with ratings, review averages, fake popularity, invented opening state, or tourism-marketplace language.
- Anonymous stock imagery, generic Vilnius skylines used for exact places, or credit hidden behind hover.
- Literal macOS folders, 3D object shelves, decorative WebGL, or physics interactions for collections.
- Hover-only index content, drag-only Viva entry, scroll hijacking, smooth-scroll replacement, or custom cursors that hide the standard pointer.
- Tiny targets, mystery icons, low-contrast inactive rows, or text that only becomes readable on hover.
- Loading theatre that delays a route; perpetual motion; parallax on reading pages; animation without state meaning.
- Fifty top-level lenses, an always-open taxonomy wall, or a generic command palette detached from place content.
- Search/filter labels unsupported by canonical data or curated membership.
- Restyling moderator/community security boundaries as casual social interaction.
- Making every page equally loud or mixing unrelated Recent.design ideas page by page.

## 25. Component, dependency, and implementation-risk notes

### Build-or-borrow decisions

| Need | Source/pattern | Decision | Performance and accessibility | Complexity |
| --- | --- | --- | --- | --- |
| Signature motion | CSS transitions/keyframes and the [Web Animations API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Animations_API) | Custom build; no Framer Motion, GSAP, Lenis, or smooth-scroll package | No new framework payload; explicitly branch on reduced motion and never gate navigation on completion | Medium |
| Explore Index overlay | [WAI-ARIA modal dialog pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/) and native dialog/inert behavior | Use native dialog only if cross-browser tests prove focus/history behavior; otherwise a small local accessible overlay utility. Do not add a UI suite for one pattern | Correct focus containment, Escape, naming, inert background, and restoration are mandatory | Medium-high testing |
| Search results | Native search input, semantic grouped lists, existing router/data | Custom build; do not add a command-palette package or fuzzy/AI search dependency in Phase 2 | Small hydration boundary; native links remain operable before enhancements | Medium |
| Progressive contribution | [GOV.UK form structure](https://www.gov.uk/service-manual/design/form-structure) | Recompose existing fields into chapters; do not import a form-wizard visual library | One decision per step improves mobile/recovery; preserve server validation and error summary | Medium-high state/recovery |
| Display type | [Familjen Grotesk source](https://github.com/Familjen-Sthlm/Familjen-Grotesk) | Phase 2 may self-host a subsetted variable WOFF2 after glyph and layout testing; no npm font wrapper | One new font request/payload; preload only if actually above the fold; test Latin Extended and fallback shift | Low-medium |
| Archive sleeve / life line | CSS grid, borders, transforms, pseudo-elements, semantic HTML | Custom build; no 3D/object library | Near-zero JS; content order does not depend on visual cover | Medium |
| Map | Existing Mapbox GL JS boundary and current spatial adapter | Re-style existing HTML markers/overlays; do not replace style/provider or add another map/canvas | Preserve current low-tier, watchdog, list alternative, and measured readiness | Medium-high regression risk |
| Page transition | Existing router/history plus local shared geometry | Do not require View Transitions in the first prototype; a CSS continuity cue is sufficient | Avoids browser-support and App Router integration risk; durable URL and focus happen first | Low |

### Principal risks and gates

| Risk | Level | Control before production consideration |
| --- | --- | --- |
| Spine consumes content width or becomes a sidebar dashboard | High visual | Validate open/closed states at 1440, 1024, 390, 320, 200% zoom; remove icons/containers and keep chapter language public |
| Expressive Home obscures what the product does | High product | First viewport must include “Vilnius,” a plain proposition, Viva context, and a direct Places alternative |
| Explore Index implies unsupported breadth | High integrity | Mark entry type, activate only repository-backed facets/curated editions, and publish a data-gap list |
| New typography fails Lithuanian names or shifts layout | Medium-high | Self-host Latin Extended WOFF2, run glyph/name specimens, measure CLS and payload, keep fallback metrics |
| Map becomes less readable over variable terrain/light | High functional | Test every Beacon/control state in day/night and low-detail fallback; retain semantic list and text labels |
| Archive sleeves become repetitive cards | Medium visual | Limit object treatment to collection entry/detail; management uses dossier/list; no unique rainbow color per sleeve |
| Mobile accumulates sticky controls again | High usability | One persistent action zone, safe-area reservation, 320 overlay audit, and physical-device follow-up |
| Motion interrupts history/focus | High accessibility | Navigation commits independently of animation; reduced-motion direct path; Back/focus regression tests |
| Token migration causes an uncontrolled product rewrite | High delivery | Phase 2 lives only under design-review/v2 with scoped tokens; production propagation requires a separate approved plan |
| Auth/community visuals weaken security meaning | High product | Preserve wording, authorization, validation, audit, and state boundaries; style only after contract tests |

## 26. Recommended Phase 2 prototype scope

Phase 2 should build **one coherent development-only mini-product**, not three competing sites:

- **/design-review/v2** — Home with final wordmark composition, open contents spine, one exact-place image tension, and the recommended Viva pull-tab.
- **/design-review/v2/explore** — the existing real Mapbox/data boundary presented with the closed spine, register Beacons, folio rail, active exploration label, list/fallback, and selected sheet.
- **/design-review/v2/vilnius** — the complete current fixture index with real names, search over supported fields, stable desktop preview, focus parity, mobile inline evidence, and honest result counts.
- **/design-review/v2/place/mo-museum** — representative exact-photo detail with why-it-fits, sources, community context, utilities, and map continuity. Include an in-prototype switch/link to one real no-photo fixture so the Field Record is judged in the same system.
- **/design-review/v2/collection/four-versions-of-vilnius-collection** — archive sleeve/contact-sheet object, public provenance, ordered contents, exact-photo and Field Record members, and responsive open state.
- **/design-review/v2/contribute** — the recommended chapter progression using the current new-place fields and validation semantics, with review and error states but no canonical write required for the visual review.

### Shared prototype states

Build one shared spine/INDEX/search system across every route. Demonstrate the three exploration levels, but enable only current Quick lenses, data-backed categories/traits, and one explicitly labelled static editorial-edition specimen. Include desktop 1440, 390 × 844, and 320 px layouts; keyboard focus; reduced motion; exact image credit; Field Record; map loading/failure/list; signed-out utility state; long-name wrapping; and realistic error text.

### Acceptance gates

1. A first-time viewer can identify the product, Vilnius scope, and entry action within the Home viewport.
2. Home, index, map, place, collection, and contribution look like one object without equal visual intensity.
3. Every signature interaction has click, keyboard, touch, reduced-motion, and 320 px behavior.
4. The prototype adds no animation/state/3D library, no second map, and no production route or shared production CSS change.
5. Screenshot review covers 1440, 390, and 320; automated checks cover keyboard-visible focus, dialog/search semantics, route history, and no horizontal overflow.
6. A performance comparison reports font bytes, route JavaScript, images requested, LCP/INP, and map readiness against the Stage 12 baseline.
7. Product-owner approval identifies which prototype elements may receive a separately planned production rollout.

### Explicitly excluded

No production propagation; no Stage 13/next product stage; no database/schema/RLS/auth change; no ranking or vilnius-rank-v1.1 change; no new taxonomy records presented as live; no data ingest; no photo uploads; no public community expansion; no navigation refactor outside review routes; no generic design-system migration.

### Product-owner decisions required before Phase 2

1. Approve or reject The Vilnius Field Ledger as the master direction while retaining Near / Elsewhere as the product name.
2. Approve the recommended bound spine, Viva pull-tab, archive sleeve, and Explore Index as the four prototype signature elements.
3. Approve Familjen Grotesk for prototype evaluation alongside retained Manrope and restricted Instrument Serif.
4. Confirm that a future production Home may replace the current root redirect, with Browse Places as a visible alternative to Viva.
5. Select the first one or two editorial editions worth researching and curating; do not approve unsupported situational labels wholesale.
6. Confirm whether Places should eventually use /vilnius or another public production URL. Phase 2 remains under design-review/v2 regardless.

**Stop condition:** This document completes Phase 1. Do not begin Phase 2 until the product owner explicitly approves the direction and prototype scope.
