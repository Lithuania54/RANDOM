# Product Brief

## Status and purpose

This is the durable product brief for a location-based, personalized discovery platform. It defines intent, boundaries, and the first vertical slice; it is not a launch specification. V1 starts in Vilnius, Lithuania, with curated seed data so quality can be evaluated before geographic scale.

## Product promise

Answer one practical question: **given who I am, where I am, how much time I have, and what I feel like doing, what should I actually do nearby?**

The product is for people who want a good next experience but cannot name it in advance. It should surface places, events, walks, trails, workshops, and community discoveries that the user was unlikely to search for directly.

## Positioning

This is a discovery product, not a universal map, listings directory, trip planner, or AI chat interface. Its defensible loop is:

1. learn a person's taste through comparative choices and behavior;
2. rank a small, context-aware set of real-world discoveries;
3. explain the match in human terms;
4. learn from saves, visits, dismissals, reviews, and trusted community input.

The experience hierarchy is non-negotiable: **world → discovery → why it matches → human context → utilities**.

## Primary jobs

- **Decide now:** find one strong nearby option for the current mood, time, budget, and radius.
- **Explore:** browse a city through lenses such as For You, Strange, Quiet, Tonight, or Outside.
- **Build identity:** calibrate and evolve an Explorer DNA without exposing raw scoring vectors.
- **Remember and share:** save discoveries and assemble expressive collections.
- **Contribute:** authenticated users can propose, confirm, review, correct, or report discoveries with visible provenance.

## Core journeys

### First visit

Enter the Vilnius world, understand the product without a long explainer, browse a useful non-personalized set, and optionally begin taste calibration.

### Returning exploration

Open on a location-aware world, switch a Discovery Lens, inspect 5–15 ranked Beacons, open an editorial discovery view, and save or route to it.

### Taste calibration

Make a short sequence of concrete trade-offs, receive an initial Explorer identity, and immediately see how recommendations changed.

### Surprise Me

Set or infer time, radius, budget, and mood; trigger a spatial selection; see enough context to trust the recommendation; reveal or begin it.

## V1 vertical slice

V1 includes a responsive Next.js foundation, design tokens, a Mapbox-based 3D Vilnius world, curated mock discoveries, custom Beacons, selected-discovery presentation, basic lenses, comparative onboarding, interpretable match scores, authentication, save/unsave, and place details.

V1 explicitly excludes large-scale imports, complex ML, route optimization, a full social graph, advanced contributor reputation, event aggregation, native apps, chatbots, and microservices.

## Product principles

- Recommend fewer, better options; never carpet the map with pins.
- Personal relevance matters more than popularity.
- Geography remains accurate even when art direction is cinematic.
- Community content is always visibly labeled and attributable.
- Recommendation explanations must come from actual scoring inputs.
- Novel interaction must retain a clear keyboard, touch, and non-map path.
- AI may structure or suggest metadata; it is neither the brand nor an authority.
- Mobile is a distinct interaction system, not a compressed desktop layout.

## V1 content and quality

Begin with 30–100 carefully written Vilnius records across multiple lenses and neighborhoods. Each record needs usable coordinates, source/provenance, a strong image or intentional placeholder, editorial summary, a small trait set, price/time context where known, and moderation state. Fake people, ratings, testimonials, and claims are prohibited.

## Evidence of product value

Instrumentation should test hypotheses rather than manufacture vanity metrics. Early signals include recommendation opens from map impressions, saves, meaningful dismissals, route starts, repeat exploration, onboarding completion, and the diversity of accepted discoveries. Targets are set only after a baseline usability study.

## Open product questions

- Which Vilnius audience is the first research cohort: residents, recent arrivals, or visitors?
- Should Surprise Me reveal the destination by default or preserve mystery until opt-in?
- Which content categories have enough reliable Vilnius supply for the first release?
- What evidence is required before showing a numeric “match” rather than a qualitative label?

These questions do not block Stage 1 design exploration.
