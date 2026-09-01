# Stage 1 Design Lab

This directory is an isolated, removable visual study. It is not the production application and has no runtime dependencies, Mapbox, Supabase, or framework scaffold.

## Open locally

Serve the repository root with any static server, then open `/design-lab/`. The prototypes also work directly as local files in browsers that permit local scripts.

Prototype paths:

- `quiet-field-notes.html`
- `living-cartography.html`
- `orbital-theatre.html`

Each prototype supports `?state=explore`, `?state=selected`, `?state=onboarding`, and `?state=beacons`. Add `&clean=1` to hide the review toolbar for screenshots. Explore and selected states respond independently at desktop and the target 390×844 mobile viewport.

## Review evidence

The `screenshots/` directory contains 18 verified captures. Each direction includes `desktop-explore`, `desktop-selected`, `desktop-onboarding`, `desktop-beacons`, `mobile-explore`, and `mobile-selected` PNGs. Desktop captures are 1440×1000; mobile captures are 390×844. The comparative score and design findings live in `../docs/DESIGN_SYSTEM.md`; decision D-009 remains proposed in `../docs/DECISIONS.md`.

## Content and imagery

Place names are recognizable Vilnius context used for a visual prototype. Match labels, distances, status, and descriptive copy are explicitly concept data, not production facts. “Photography” is purpose-built CSS/SVG art direction—not downloaded photography—so no third-party image rights are implied.

## Typeface sources and licensing

All prototype fonts are loaded remotely from Google Fonts and are distributed under the SIL Open Font License (OFL); no font binaries are committed.

- Quiet Field Notes: [Newsreader](https://fonts.google.com/specimen/Newsreader), [IBM Plex Sans](https://fonts.google.com/specimen/IBM+Plex+Sans), [IBM Plex Mono](https://fonts.google.com/specimen/IBM+Plex+Mono)
- Living Cartography: [Instrument Serif](https://fonts.google.com/specimen/Instrument+Serif), [Manrope](https://fonts.google.com/specimen/Manrope), [IBM Plex Mono](https://fonts.google.com/specimen/IBM+Plex+Mono)
- Orbital Theatre: [Bricolage Grotesque](https://fonts.google.com/specimen/Bricolage+Grotesque), [DM Sans](https://fonts.google.com/specimen/DM+Sans), [Space Mono](https://fonts.google.com/specimen/Space+Mono)
- [Google Fonts licensing FAQ](https://developers.google.com/fonts/faq)

## Keyboard and reduced motion

All interactive Beacons are buttons, review-state links are semantic navigation, focus is visible, and a map-independent list can be opened from Explore. `prefers-reduced-motion: reduce` removes camera, pulse, and reveal animation while keeping state changes immediate.
