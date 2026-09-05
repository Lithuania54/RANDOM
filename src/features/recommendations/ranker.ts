import { getDiscoveryLens } from "@/features/recommendations/lenses";
import { RANK_CONFIG, RANK_VERSION } from "@/features/recommendations/rank-config";
import {
  RANK_FACTORS,
  type PlaceTraitEvidence,
  type QualitativeMatch,
  type RankCandidate,
  type RankFactor,
  type RankFactorContribution,
  type RankInput,
  type RankedDiscoveryResult,
  type RankedDiscoveryView,
  type RankReasonCode,
  type RankingInteractionEvidence,
  type RankingRun,
  type UserPreferenceEvidence,
} from "@/features/recommendations/ranking-contract";

interface FeatureValue {
  confidence: number;
  value: number;
}

interface TasteFeature extends FeatureValue {
  compatibleTraits: Array<{
    compatibility: number;
    preference: UserPreferenceEvidence;
    trait: PlaceTraitEvidence;
  }>;
}

interface ScoredCandidate {
  baseScore: number;
  candidate: RankCandidate;
  diversityAdjustment: number;
  factorContributions: RankFactorContribution[];
  features: Partial<Record<RankFactor, FeatureValue>>;
  qualitativeMatch: QualitativeMatch;
  reasonCodes: RankReasonCode[];
  reliability: number;
  scoreInternal: number;
  taste: TasteFeature | null;
}

function clamp(value: number, minimum = 0, maximum = 1): number {
  return Math.min(maximum, Math.max(minimum, value));
}

function round(value: number, places = 4): number {
  return Number(value.toFixed(places));
}

export function isHardEligible(candidate: RankCandidate): boolean {
  return Object.values(candidate.eligibility).every(Boolean);
}

function effectiveTraitConfidence(trait: PlaceTraitEvidence): number {
  if (trait.confidence !== null) return trait.confidence;
  return trait.origin === "curated" || trait.origin === "source_rule"
    ? RANK_CONFIG.evidence.curatedTraitConfidencePrior
    : 0;
}

/**
 * Signed compatibility is `(1 + userValue × placeValue) / 2`, averaged over
 * overlapping dimensions with `userConfidence × placeConfidence` weights.
 * Unsupported dimensions do not enter the denominator.
 */
export function calculateTasteMatch(
  preferences: readonly UserPreferenceEvidence[],
  placeTraits: readonly PlaceTraitEvidence[],
): TasteFeature | null {
  const preferenceByTrait = new Map(
    preferences
      .filter(
        (preference) =>
          preference.confidence >= RANK_CONFIG.evidence.minimumTraitConfidence,
      )
      .map((preference) => [preference.trait, preference]),
  );
  const overlaps = placeTraits.flatMap((trait) => {
    const preference = preferenceByTrait.get(trait.trait);
    const placeConfidence = effectiveTraitConfidence(trait);
    if (!preference || placeConfidence < RANK_CONFIG.evidence.minimumTraitConfidence) {
      return [];
    }
    return [
      {
        compatibility: clamp((1 + preference.value * trait.value) / 2),
        preference,
        trait,
        weight: preference.confidence * placeConfidence,
      },
    ];
  });
  const weightTotal = overlaps.reduce((total, overlap) => total + overlap.weight, 0);
  if (!overlaps.length || weightTotal <= 0) return null;

  const value = overlaps.reduce(
    (total, overlap) => total + overlap.compatibility * overlap.weight,
    0,
  );
  const maximumWeight = overlaps.reduce(
    (total, overlap) => total + overlap.preference.confidence,
    0,
  );

  return {
    value: round(value / weightTotal),
    confidence: round(clamp(weightTotal / Math.max(maximumWeight, 0.001))),
    compatibleTraits: overlaps
      .map((overlap) => ({
        compatibility: overlap.compatibility,
        preference: overlap.preference,
        trait: overlap.trait,
      }))
      .sort(
        (left, right) =>
          right.compatibility * right.preference.confidence -
            left.compatibility * left.preference.confidence ||
          left.trait.trait.localeCompare(right.trait.trait),
      ),
  };
}

function calculateContextFit(
  candidate: RankCandidate,
  lensId: RankInput["context"]["lensId"],
): FeatureValue {
  const lens = getDiscoveryLens(lensId);
  const traits = new Map(candidate.placeTraits.map((trait) => [trait.trait, trait]));
  const preferredValue =
    lens.preferredTraits.reduce(
      (total, trait) => total + (traits.get(trait)?.value ?? 0),
      0,
    ) / Math.max(1, lens.preferredTraits.length);
  const suppressedValue =
    lens.suppressedTraits.reduce(
      (total, trait) => total + (traits.get(trait)?.value ?? 0),
      0,
    ) / Math.max(1, lens.suppressedTraits.length);

  return {
    value: round(clamp(0.34 + preferredValue * 0.66 - suppressedValue * 0.42)),
    confidence: RANK_CONFIG.evidence.curatedTraitConfidencePrior,
  };
}

export function calculateDistanceFit(
  distanceMeters: number,
  lensId: RankInput["context"]["lensId"],
): FeatureValue {
  const lens = getDiscoveryLens(lensId);
  const bucket = RANK_CONFIG.distance.quantizationMeters;
  const quantizedDistance = Math.round(Math.max(0, distanceMeters) / bucket) * bucket;
  const decay = RANK_CONFIG.distance.baseDecayMeters * lens.distanceToleranceMultiplier;
  const value = Math.exp(
    -Math.pow(quantizedDistance / decay, RANK_CONFIG.distance.exponent),
  );
  return { value: round(value), confidence: 0.9 };
}

function calculateQuality(candidate: RankCandidate): FeatureValue {
  const evidence = candidate.qualityEvidence;
  const values = [
    evidence.exactPlacePhoto ? 1 : 0,
    evidence.editorialComplete ? 1 : 0,
    evidence.priceContextKnown ? 1 : 0.55,
    clamp(evidence.sourceCount / 2),
  ];
  return {
    value: round(values.reduce((total, value) => total + value, 0) / values.length),
    confidence: 0.82,
  };
}

function recentInteractionsFor(
  interactions: readonly RankingInteractionEvidence[],
  discoveryId: string,
): RankingInteractionEvidence[] {
  return interactions.filter((interaction) => interaction.discoveryId === discoveryId);
}

function calculateNovelty(
  candidate: RankCandidate,
  interactions: readonly RankingInteractionEvidence[],
): FeatureValue {
  const recent = recentInteractionsFor(interactions, candidate.discovery.id);
  if (recent.length) {
    const penalty = recent.reduce((total, interaction) => {
      if (interaction.eventName === "discovery_visited") return total + 0.5;
      if (interaction.eventName === "discovery_opened") return total + 0.28;
      if (interaction.eventName === "discovery_impression") return total + 0.12;
      return total;
    }, 0);
    return { value: round(clamp(0.92 - penalty)), confidence: 0.88 };
  }

  const deliberatePriorTraits = new Set(["unexpected", "local", "experimental"]);
  const priorMatches = candidate.placeTraits.filter((trait) =>
    deliberatePriorTraits.has(trait.trait),
  ).length;
  return {
    value: round(clamp(0.58 + priorMatches * 0.09)),
    confidence: 0.48,
  };
}

function calculateBehaviorFit(
  candidate: RankCandidate,
  interactions: readonly RankingInteractionEvidence[],
): FeatureValue | null {
  const recent = recentInteractionsFor(interactions, candidate.discovery.id);
  const latestSave = recent
    .filter(
      (event) =>
        event.eventName === "discovery_saved" || event.eventName === "discovery_unsaved",
    )
    .sort((left, right) => right.occurredAt.localeCompare(left.occurredAt))[0];
  const explicit = recent.filter(
    (interaction) =>
      (interaction === latestSave && interaction.eventName === "discovery_saved") ||
      interaction.eventName === "discovery_liked" ||
      interaction.eventName === "discovery_disliked" ||
      interaction.eventName === "discovery_dismissed" ||
      interaction.eventName === "discovery_visited",
  );
  if (!explicit.length) return null;

  const latest = explicit.sort((left, right) =>
    right.occurredAt.localeCompare(left.occurredAt),
  )[0];
  const positive =
    latest.eventName === "discovery_saved" ||
    latest.eventName === "discovery_liked" ||
    latest.eventName === "discovery_visited";
  return { value: positive ? 0.82 : 0.18, confidence: 0.75 };
}

function calculateCommunityConfidence(candidate: RankCandidate): FeatureValue {
  const evidence = candidate.communityEvidence;
  const values = [
    evidence.verified ? 1 : 0,
    evidence.moderationApproved ? 1 : 0,
    clamp(evidence.sourceCount / 2),
  ];
  return {
    value: round(values.reduce((total, value) => total + value, 0) / values.length),
    confidence: evidence.provenanceClass === "community" ? 0.68 : 0.78,
  };
}

function effectiveFactorWeight(
  factor: RankFactor,
  lensId: RankInput["context"]["lensId"],
): number {
  const multiplier = getDiscoveryLens(lensId).factorMultipliers[factor] ?? 1;
  return RANK_CONFIG.baseWeights[factor] * multiplier;
}

function qualitativeMatch(score: number): QualitativeMatch {
  if (score >= RANK_CONFIG.qualitativeThresholds.strong) return "strong";
  if (score >= RANK_CONFIG.qualitativeThresholds.worthALook) return "worth-a-look";
  return "different-direction";
}

function buildReasonCodes(
  scored: ScoredCandidate,
  lensId: RankInput["context"]["lensId"],
): RankReasonCode[] {
  const reasons: RankReasonCode[] = [];
  const positiveTaste = scored.taste?.compatibleTraits.find(
    (overlap) => overlap.preference.value > 0.1 && overlap.compatibility > 0.56,
  );
  if (positiveTaste) {
    reasons.push({
      code: "taste_trait_match",
      trait: positiveTaste.trait.trait,
      direction: "prefers",
    });
  }

  const lens = getDiscoveryLens(lensId);
  const lensTraits = lens.preferredTraits.filter((trait) =>
    scored.candidate.placeTraits.some(
      (candidateTrait) => candidateTrait.trait === trait && candidateTrait.value > 0,
    ),
  );
  if (lensTraits.length) {
    reasons.push({ code: "lens_trait_fit", lensId, traits: lensTraits.slice(0, 2) });
  }
  if (scored.candidate.distanceMeters <= 4_500) {
    reasons.push({
      code: "nearby_distance",
      distanceMeters: Math.round(scored.candidate.distanceMeters),
    });
  }
  if (
    reasons.length < 2 &&
    scored.features.novelty &&
    scored.features.novelty.value >= 0.67
  ) {
    reasons.push({ code: "novel_direction" });
  }
  if (reasons.length < 2) reasons.push({ code: "curated_evidence" });
  return reasons.slice(0, 3);
}

export function renderRankReason(reason: RankReasonCode): string {
  switch (reason.code) {
    case "taste_trait_match":
      return `Matches your preference for ${reason.trait.replaceAll("-", " ")} places.`;
    case "lens_trait_fit":
      return `${reason.traits.map((trait) => trait.replaceAll("-", " ")).join(" and ")} for the ${getDiscoveryLens(reason.lensId).label} Lens.`;
    case "nearby_distance": {
      const kilometers = Math.max(0.1, reason.distanceMeters / 1_000);
      return `${kilometers.toFixed(1)} km from the current area.`;
    }
    case "curated_evidence":
      return "Verified place evidence with an exact-place photograph.";
    case "novel_direction":
      return "A less-obvious direction in this discovery field.";
    case "recently_less_seen":
      return "Less recently seen than nearby alternatives.";
    case "behavior_signal":
      return reason.direction === "positive"
        ? "Consistent with a previous explicit place signal."
        : "Included despite a previous negative signal because other evidence is strong.";
  }
}

function scoreCandidate(input: RankInput, candidate: RankCandidate): ScoredCandidate {
  const taste = calculateTasteMatch(input.preferences ?? [], candidate.placeTraits);
  const behavior = calculateBehaviorFit(candidate, input.interactions ?? []);
  const features: Partial<Record<RankFactor, FeatureValue>> = {
    context_fit: calculateContextFit(candidate, input.context.lensId),
    quality: calculateQuality(candidate),
    distance_fit: calculateDistanceFit(candidate.distanceMeters, input.context.lensId),
    novelty: calculateNovelty(candidate, input.interactions ?? []),
    community_confidence: calculateCommunityConfidence(candidate),
  };
  if (taste) features.taste_match = taste;
  if (behavior) features.behavior_fit = behavior;

  const availableWeight = RANK_FACTORS.reduce((total, factor) => {
    return (
      total + (features[factor] ? effectiveFactorWeight(factor, input.context.lensId) : 0)
    );
  }, 0);
  const factorContributions: RankFactorContribution[] = RANK_FACTORS.map((factor) => {
    const feature = features[factor];
    const normalizedWeight = feature
      ? effectiveFactorWeight(factor, input.context.lensId) /
        Math.max(availableWeight, 0.001)
      : 0;
    return {
      factor,
      available: Boolean(feature),
      normalizedValue: feature?.value ?? null,
      evidenceConfidence: feature?.confidence ?? 0,
      normalizedWeight: round(normalizedWeight),
      weightedContribution: round((feature?.value ?? 0) * normalizedWeight),
    };
  });
  const baseScore = factorContributions.reduce(
    (total, factor) => total + factor.weightedContribution,
    0,
  );
  const evidenceCoverage = RANK_FACTORS.reduce((total, factor) => {
    const feature = features[factor];
    return total + RANK_CONFIG.baseWeights[factor] * (feature?.confidence ?? 0);
  }, 0);
  const reliability =
    RANK_CONFIG.evidence.reliabilityFloor +
    (1 - RANK_CONFIG.evidence.reliabilityFloor) * clamp(evidenceCoverage);
  const scoreInternal = clamp(baseScore * reliability);
  const scored: ScoredCandidate = {
    baseScore: round(baseScore),
    candidate,
    diversityAdjustment: 0,
    factorContributions,
    features,
    qualitativeMatch: qualitativeMatch(scoreInternal),
    reasonCodes: [],
    reliability: round(reliability),
    scoreInternal: round(scoreInternal),
    taste,
  };
  scored.reasonCodes = buildReasonCodes(scored, input.context.lensId);
  return scored;
}

function stableScoreSort(left: ScoredCandidate, right: ScoredCandidate): number {
  const scoreDifference = right.scoreInternal - left.scoreInternal;
  if (Math.abs(scoreDifference) > RANK_CONFIG.stability.nearTieEpsilon) {
    return scoreDifference;
  }
  const leftQuality = left.features.quality?.value ?? 0;
  const rightQuality = right.features.quality?.value ?? 0;
  if (leftQuality !== rightQuality) return rightQuality - leftQuality;
  const distanceDifference = left.candidate.distanceMeters - right.candidate.distanceMeters;
  if (Math.abs(distanceDifference) >= RANK_CONFIG.distance.quantizationMeters) {
    return distanceDifference;
  }
  return left.candidate.discovery.id.localeCompare(right.candidate.discovery.id);
}

function geographicDistanceMeters(left: RankCandidate, right: RankCandidate): number {
  const latitudeScale = 111_320;
  const averageLatitude =
    ((left.discovery.location.latitude + right.discovery.location.latitude) / 2) *
    (Math.PI / 180);
  const longitudeScale = latitudeScale * Math.cos(averageLatitude);
  const x =
    (left.discovery.location.longitude - right.discovery.location.longitude) *
    longitudeScale;
  const y =
    (left.discovery.location.latitude - right.discovery.location.latitude) * latitudeScale;
  return Math.hypot(x, y);
}

function diversityPenalty(
  candidate: ScoredCandidate,
  selected: readonly ScoredCandidate[],
): number {
  const sameCategory = selected.filter(
    (item) => item.candidate.discovery.category === candidate.candidate.discovery.category,
  ).length;
  const sameNeighborhood = selected.filter(
    (item) =>
      item.candidate.discovery.neighborhood === candidate.candidate.discovery.neighborhood,
  ).length;
  const closePlaces = selected.filter(
    (item) =>
      geographicDistanceMeters(item.candidate, candidate.candidate) <
      RANK_CONFIG.diversity.closeDistanceMeters,
  ).length;
  return (
    sameCategory * RANK_CONFIG.diversity.categoryPenalty +
    sameNeighborhood * RANK_CONFIG.diversity.neighborhoodPenalty +
    closePlaces * RANK_CONFIG.diversity.closePlacePenalty
  );
}

function selectDiversely(
  scored: readonly ScoredCandidate[],
  limit: number,
): ScoredCandidate[] {
  const remaining = [...scored];
  const selected: ScoredCandidate[] = [];
  while (remaining.length && selected.length < limit) {
    const categoryCounts = new Map<string, number>();
    for (const item of selected) {
      const category = item.candidate.discovery.category;
      categoryCounts.set(category, (categoryCounts.get(category) ?? 0) + 1);
    }
    const alternativesRemain = remaining.some(
      (item) =>
        (categoryCounts.get(item.candidate.discovery.category) ?? 0) <
        RANK_CONFIG.diversity.maximumPerCategory,
    );
    const eligibleRemaining = alternativesRemain
      ? remaining.filter(
          (item) =>
            (categoryCounts.get(item.candidate.discovery.category) ?? 0) <
            RANK_CONFIG.diversity.maximumPerCategory,
        )
      : remaining;
    const next = eligibleRemaining
      .map((item) => ({ item, penalty: diversityPenalty(item, selected) }))
      .sort(
        (left, right) =>
          right.item.scoreInternal -
            right.penalty -
            (left.item.scoreInternal - left.penalty) ||
          stableScoreSort(left.item, right.item),
      )[0];
    const chosen = { ...next.item, diversityAdjustment: round(-next.penalty) };
    selected.push(chosen);
    remaining.splice(
      remaining.findIndex(
        (item) => item.candidate.discovery.id === chosen.candidate.discovery.id,
      ),
      1,
    );
  }
  return selected;
}

function addExplorationSlot(
  selected: ScoredCandidate[],
  allScored: readonly ScoredCandidate[],
): ScoredCandidate[] {
  if (selected.length < 2) return selected;
  const selectedIds = new Set(selected.map((item) => item.candidate.discovery.id));
  const candidate = allScored.find((item) => {
    const taste = item.features.taste_match?.value;
    return (
      !selectedIds.has(item.candidate.discovery.id) &&
      item.scoreInternal >= RANK_CONFIG.diversity.explorationMinimumScore &&
      (taste === undefined || taste <= RANK_CONFIG.diversity.explorationMaximumTaste) &&
      (item.features.quality?.value ?? 0) >= 0.75
    );
  });
  if (!candidate) return selected;
  return [
    ...selected.slice(0, -1),
    { ...candidate, reasonCodes: [{ code: "novel_direction" }] },
  ];
}

export function rankDiscoveries(input: RankInput): RankingRun {
  const totalStarted = performance.now();
  const eligible = input.candidates.filter(isHardEligible);
  const featuresStarted = performance.now();
  const scored = eligible
    .map((candidate) => scoreCandidate(input, candidate))
    .sort(stableScoreSort);
  const featureCalculationMs = performance.now() - featuresStarted;
  const rerankStarted = performance.now();
  const requestedLimit = Math.min(
    RANK_CONFIG.output.maximumLimit,
    Math.max(1, input.limit ?? RANK_CONFIG.output.defaultLimit),
  );
  let selected = selectDiversely(scored, Math.min(requestedLimit, scored.length));
  selected = addExplorationSlot(selected, scored);

  if (input.selectedDiscoveryId) {
    const selectedItem = scored.find(
      (item) => item.candidate.discovery.id === input.selectedDiscoveryId,
    );
    if (
      selectedItem &&
      !selected.some((item) => item.candidate.discovery.id === input.selectedDiscoveryId)
    ) {
      selected = [...selected.slice(0, -1), selectedItem];
    }
  }

  const results = selected.map((item, index): RankedDiscoveryResult => {
    const exploration =
      item.reasonCodes.length === 1 && item.reasonCodes[0]?.code === "novel_direction";
    return {
      discovery: item.candidate.discovery,
      rank: index + 1,
      rankVersion: RANK_VERSION,
      reliability: item.reliability,
      exploration,
      qualitativeMatch: item.qualitativeMatch,
      reasonCodes: item.reasonCodes,
      reasons: item.reasonCodes.map(renderRankReason),
      diagnostics: {
        baseScore: item.baseScore,
        scoreInternal: item.scoreInternal,
        diversityAdjustment: item.diversityAdjustment,
        factorContributions: item.factorContributions,
      },
    };
  });
  const rerankMs = performance.now() - rerankStarted;
  return {
    candidateCount: input.candidates.length,
    eligibleCount: eligible.length,
    results,
    timings: {
      candidateRetrievalMs: 0,
      featureCalculationMs: round(featureCalculationMs, 3),
      rerankMs: round(rerankMs, 3),
      totalMs: round(performance.now() - totalStarted, 3),
    },
  };
}

export function toRankedDiscoveryView(result: RankedDiscoveryResult): RankedDiscoveryView {
  return {
    ...result.discovery,
    rank: result.rank,
    rankVersion: result.rankVersion,
    qualitativeMatch: result.qualitativeMatch,
    exploration: result.exploration,
    reasonCodes: result.reasonCodes,
    reasons: result.reasons,
  };
}
