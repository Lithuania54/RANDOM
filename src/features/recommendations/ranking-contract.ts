import type {
  Discovery,
  DiscoveryTrait,
  GeographicPoint,
  LensId,
} from "@/features/discoveries/discovery";

export const RANK_FACTORS = [
  "taste_match",
  "context_fit",
  "quality",
  "distance_fit",
  "novelty",
  "behavior_fit",
  "community_confidence",
] as const;

export type RankFactor = (typeof RANK_FACTORS)[number];

export type QualitativeMatch = "strong" | "worth-a-look" | "different-direction";

export interface PlaceTraitEvidence {
  trait: DiscoveryTrait;
  value: number;
  confidence: number | null;
  origin: "curated" | "source_rule" | "community" | "model";
  ruleVersion: string;
}

export interface UserPreferenceEvidence {
  trait: DiscoveryTrait;
  value: number;
  confidence: number;
  source: "onboarding" | "manual" | "behavior";
  ruleVersion: string | null;
}

export type RankingInteractionName =
  | "discovery_impression"
  | "discovery_opened"
  | "discovery_saved"
  | "discovery_unsaved"
  | "discovery_liked"
  | "discovery_disliked"
  | "discovery_dismissed"
  | "discovery_visited"
  | "route_started";

export interface RankingInteractionEvidence {
  discoveryId: string;
  eventName: RankingInteractionName;
  occurredAt: string;
}

export interface RankCandidateEligibility {
  displayComplete: boolean;
  moderationApproved: boolean;
  operating: boolean;
  published: boolean;
  verified: boolean;
  withinHardRadius: boolean;
}

export interface RankCandidate {
  canonicalId: string;
  discovery: Discovery;
  distanceMeters: number;
  eligibility: RankCandidateEligibility;
  placeTraits: PlaceTraitEvidence[];
  qualityEvidence: {
    editorialComplete: boolean;
    exactPlacePhoto: boolean;
    priceContextKnown: boolean;
    sourceCount: number;
  };
  communityEvidence: {
    moderationApproved: boolean;
    provenanceClass: "curated" | "community" | "sourced" | "hybrid";
    sourceCount: number;
    verified: boolean;
  };
}

export interface RankContext {
  lensId: LensId;
  location: GeographicPoint;
  radiusMeters: number;
  localHour?: number;
  budget?: "free" | "low" | "moderate";
  availableDurationMinutes?: number;
  mobilityMode?: "walk" | "cycle" | "transit";
}

export interface RankInput {
  candidates: readonly RankCandidate[];
  context: RankContext;
  interactions?: readonly RankingInteractionEvidence[];
  limit?: number;
  preferences?: readonly UserPreferenceEvidence[];
  selectedDiscoveryId?: string | null;
}

export interface RankFactorContribution {
  available: boolean;
  evidenceConfidence: number;
  factor: RankFactor;
  normalizedValue: number | null;
  normalizedWeight: number;
  weightedContribution: number;
}

export type RankReasonCode =
  | {
      code: "taste_trait_match";
      trait: DiscoveryTrait;
      direction: "prefers" | "avoids";
    }
  | { code: "lens_trait_fit"; lensId: LensId; traits: DiscoveryTrait[] }
  | { code: "nearby_distance"; distanceMeters: number }
  | { code: "curated_evidence" }
  | { code: "novel_direction" }
  | { code: "recently_less_seen" }
  | { code: "behavior_signal"; direction: "positive" | "negative" };

export interface RankDiagnostics {
  baseScore: number;
  diversityAdjustment: number;
  factorContributions: RankFactorContribution[];
  scoreInternal: number;
}

export interface RankedDiscoveryResult {
  diagnostics: RankDiagnostics;
  discovery: Discovery;
  exploration: boolean;
  qualitativeMatch: QualitativeMatch;
  rank: number;
  rankVersion: string;
  reasonCodes: RankReasonCode[];
  reasons: string[];
  reliability: number;
}

/** Product-safe shape sent across the Server/Client Component boundary. */
export interface RankedDiscoveryView extends Discovery {
  exploration: boolean;
  qualitativeMatch: QualitativeMatch;
  rank: number;
  rankVersion: string;
  reasonCodes: RankReasonCode[];
  reasons: string[];
}

export interface RankingTimings {
  candidateRetrievalMs: number;
  featureCalculationMs: number;
  rerankMs: number;
  totalMs: number;
}

export interface RankingRun {
  candidateCount: number;
  eligibleCount: number;
  results: RankedDiscoveryResult[];
  timings: RankingTimings;
}

export type RankingSource = "postgis" | "fixture-fallback";

export type PersonalizationStatus =
  "anonymous" | "authenticated-no-evidence" | "personalized" | "preference-fallback";

export interface ExploreRankingBundle {
  journey: {
    expectedDurationMinutes: number | null;
    pathKind: "authored-path" | "story-connector";
    pathCoordinates: readonly (readonly [number, number])[] | null;
    slug: string;
    summary: string;
    title: string;
  };
  journeyStops: RankedDiscoveryView[];
  personalizationStatus: PersonalizationStatus;
  rankedByLens: Record<LensId, RankedDiscoveryView[]>;
  rankVersion: string;
  source: RankingSource;
}
