import type { RankFactor } from "@/features/recommendations/ranking-contract";

export const RANK_VERSION = "vilnius-rank-v1.1" as const;

export const RANK_CONFIG = {
  version: RANK_VERSION,
  onboardingVersion: "vilnius-taste-v1",
  lensVersion: "vilnius-lenses-v1",
  baseWeights: {
    taste_match: 0.32,
    context_fit: 0.18,
    quality: 0.12,
    distance_fit: 0.12,
    novelty: 0.1,
    behavior_fit: 0.08,
    community_confidence: 0.08,
  } satisfies Record<RankFactor, number>,
  evidence: {
    reliabilityFloor: 0.72,
    curatedTraitConfidencePrior: 0.65,
    minimumTraitConfidence: 0.05,
  },
  distance: {
    hardRadiusMeters: 15_000,
    baseDecayMeters: 3_500,
    quantizationMeters: 250,
    exponent: 1.25,
  },
  qualitativeThresholds: {
    strong: 0.72,
    worthALook: 0.54,
  },
  diversity: {
    categoryPenalty: 0.045,
    closeDistanceMeters: 350,
    closePlacePenalty: 0.035,
    neighborhoodPenalty: 0.018,
    maximumPerCategory: 3,
    explorationMinimumScore: 0.42,
    explorationMaximumTaste: 0.64,
  },
  stability: {
    nearTieEpsilon: 0.004,
  },
  output: {
    defaultLimit: 8,
    maximumLimit: 15,
    minimumUsefulSupply: 5,
  },
} as const;

const weightTotal = Object.values(RANK_CONFIG.baseWeights).reduce(
  (total, weight) => total + weight,
  0,
);

if (Math.abs(weightTotal - 1) > Number.EPSILON * 10) {
  throw new Error(`${RANK_VERSION} factor weights must sum to 1`);
}
