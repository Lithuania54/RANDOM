# Recommendation Engine V1

## Goal

Rank a small set of nearby, eligible discoveries in a way that is useful, diverse, explainable, and reproducible. V1 is deterministic TypeScript/SQL with versioned configuration. It does not require embeddings, collaborative filtering, or a separate ranking service.

## Ranking pipeline

```text
context + user + lens
  → eligibility filters
  → spatial candidate retrieval
  → normalized feature calculation
  → weighted score
  → confidence adjustment
  → diversity rerank
  → 5–15 results + reasons + rank version
```

### 1. Context

Inputs may include location or selected map area, radius/viewport, current or chosen time, lens, budget, available duration, mobility mode, and authenticated taste profile. Missing inputs remain unknown; do not invent precision.

### 2. Hard eligibility

Remove candidates that are unpublished, rejected, permanently closed, outside hard geographic/time constraints, inaccessible under a selected constraint, blocked by the user, or lacking the minimum content/provenance required for display. Hard constraints are never softened by a high taste score.

### 3. Candidate generation

Use PostGIS to retrieve a bounded pool near the point or inside the viewport. Apply coarse category/time/lens predicates in SQL. V1 may retrieve roughly 50–200 candidates before ranking, but the value must be profiled and capped rather than treated as a promise.

## Features

Normalize every factor to `[0,1]` and keep its raw evidence.

| Factor | Meaning | Initial weight |
| --- | --- | ---: |
| `taste_match` | Similarity between confident user and place traits | 0.32 |
| `context_fit` | Time, duration, open/event status, budget, mood/lens | 0.18 |
| `quality` | Structured ratings/editorial quality with sample confidence | 0.12 |
| `distance_fit` | Useful decay by mode/radius, not simply “nearest wins” | 0.12 |
| `novelty` | Not recently shown/visited; less obvious discovery | 0.10 |
| `behavior_fit` | Similarity to the user's explicit positive/negative history | 0.08 |
| `community_confidence` | Confirmation, accuracy, provenance, moderation quality | 0.08 |

Weights sum to 1.0 and live in a typed, versioned configuration, optionally overridden by lens. These are prototype priors, not learned truth.

### Taste similarity

Compute a confidence-weighted similarity across overlapping traits. A simple V1 form is weighted cosine similarity or one minus normalized weighted distance. Ignore dimensions with insufficient confidence rather than treating them as neutral evidence. Keep explicit preferences more influential than weak behavioral inference.

### Distance fit

Use a mode- and context-dependent decay curve. A 20-minute walk may be acceptable for a viewpoint and poor for a quick coffee. Distance cannot exceed the user's hard radius, but it should not dominate within a reasonable band.

### Quality and community confidence

Use Bayesian/shrunk aggregates so one five-star review does not beat a well-supported place. Curated editorial confidence, source freshness, confirmation counts, and report status are separate inputs. Community origin is a visible provenance state, not a negative score by itself.

## Score

```text
base = Σ(weight[factor] × factor_value)
adjusted = base × evidence_reliability
final = clamp(adjusted - repetition_penalty, 0, 1)
display_score = round(final × 100)
```

`evidence_reliability` reflects how much real user/place evidence exists and has a conservative floor so cold-start results remain useful. It must not hide new community places solely because they have fewer interactions. A separate editorial/community exploration quota protects discovery.

A numeric match is shown only after UX research confirms users understand it and the score is calibrated. Until then, use labels such as “strong match” with specific reasons. Seed/mock scores must be marked as demonstration data in development.

## Discovery Lenses

A lens changes interpretation, not just visibility. Each lens configuration may:

- adjust feature weights;
- boost or suppress trait/category ranges;
- change distance/duration tolerance;
- require time/event eligibility;
- set diversity quotas;
- provide a short editorial explanation and atmosphere token.

Lens IDs and configurations are versioned. Product copy and map styling consume the same lens definition so visual mood cannot drift from rank behavior.

## Diversity reranking

After base scoring, greedily select the final set with explicit penalties/caps for near-duplicates:

- avoid adjacent records with the same category or source;
- limit multiple discoveries at the same venue;
- prefer geographic spread appropriate to zoom;
- reserve at least one exploratory result when enough eligible evidence exists;
- keep selected/saved items stable during small map movements.

This can begin as deterministic category/geohash caps and later evolve to maximal marginal relevance. Never randomize the whole result list; “Surprise Me” samples from a high-quality eligible band with a logged seed.

## Explanations

Generate “why it matches” from the largest positive, well-supported factor contributions and factual context. Examples: “quiet and architectural, 12 minutes away” or “open tonight and unlike places you usually see.” Do not infer unsupported identity claims or use generic AI copy. Return structured reason codes plus authored templates so copy is testable and localizable.

## Cold start and learning

Before onboarding, use contextual relevance, curated quality, distance, and a deliberate variety prior. Comparative onboarding writes explicit trait preferences and confidence. Later interactions update separate behavioral aggregates; they never silently overwrite explicit choices. Negative signals such as dismissal require context—one dismissal is not a permanent dislike.

Only track useful canonical events defined in `DATA_MODEL.md`. Down-weight repeated impressions and accidental opens; saves, explicit likes/dislikes, visits, and structured reviews carry progressively stronger evidence.

## Reproducibility and privacy

Every impression records rank configuration version, lens, candidate/rank position, displayed score/label, reason codes, and only the coarse context needed to debug it. Avoid general analytics payloads containing exact location or full taste vectors. Define retention and consent before production behavior collection.

## Test strategy

- Unit tests for factor normalization, missing evidence, decay curves, and score bounds.
- Golden fixtures for representative Explorer profiles and Vilnius candidates.
- Property tests: hard-ineligible items never surface; changing a positive trait cannot reduce its direct factor; outputs remain bounded.
- Diversity tests for category, venue, geography, and exploratory quotas.
- Explanation tests ensure each reason maps to actual evidence.
- SQL integration tests confirm spatial limits and indexes.
- Offline evaluation reports compare rank versions on the same fixtures before a configuration changes.

## Acceptance criteria for V1 ranking

- The same inputs and rank version produce the same ordered result.
- Weights and lens modifiers are centralized and validated.
- Every result includes factor contributions and at least one supported reason.
- Hard constraints and moderation status cannot be bypassed by scoring.
- The final set is 5–15 items and satisfies defined diversity rules when supply allows.
- Rank latency is measured against the V1 candidate pool and fits the Explore interaction budget.
- No embeddings, model API, or vector database are required.

## Later evolution

Add collaborative signals, learned weights, embeddings, or pgvector only when behavior volume and offline evaluation demonstrate a specific ranking gap. Any learned system must preserve provenance, constraint enforcement, diversity, reason generation, and rollback to a known rank version.

