import { describe, expect, it } from "vitest";

import { verifiedVilniusDiscoveries } from "@/data/seed/vilnius-discoveries";
import type { Discovery, DiscoveryTrait } from "@/features/discoveries/discovery";
import { RANK_CONFIG, RANK_VERSION } from "@/features/recommendations/rank-config";
import {
  calculateTasteMatch,
  isHardEligible,
  rankDiscoveries,
} from "@/features/recommendations/ranker";
import type {
  RankCandidate,
  UserPreferenceEvidence,
} from "@/features/recommendations/ranking-contract";
import { RANKING_REVIEW_PROFILES } from "@/features/recommendations/review-profiles";

const centre = { longitude: 25.2837, latitude: 54.6848 };

function distanceMeters(discovery: Discovery): number {
  const latitudeScale = 111_320;
  const longitudeScale = latitudeScale * Math.cos(centre.latitude * (Math.PI / 180));
  return Math.hypot(
    (discovery.location.longitude - centre.longitude) * longitudeScale,
    (discovery.location.latitude - centre.latitude) * latitudeScale,
  );
}

function candidate(discovery: Discovery, index: number): RankCandidate {
  return {
    canonicalId: discovery.id,
    discovery,
    distanceMeters: distanceMeters(discovery) + index,
    eligibility: {
      displayComplete: true,
      moderationApproved: true,
      operating: true,
      published: true,
      verified: true,
      withinHardRadius: true,
    },
    placeTraits: discovery.traits.map((trait) => ({
      trait,
      value: 1,
      confidence: null,
      origin: "curated",
      ruleVersion: "seed-traits-v1",
    })),
    qualityEvidence: {
      editorialComplete: true,
      exactPlacePhoto: true,
      priceContextKnown: discovery.priceContext !== "verify",
      sourceCount: 2,
    },
    communityEvidence: {
      moderationApproved: true,
      provenanceClass: "curated",
      sourceCount: 2,
      verified: true,
    },
  };
}

const candidates = verifiedVilniusDiscoveries.slice(0, 16).map(candidate);

function preference(
  trait: DiscoveryTrait,
  value: number,
  confidence = 0.9,
): UserPreferenceEvidence {
  return {
    trait,
    value,
    confidence,
    source: "onboarding",
    ruleVersion: "vilnius-taste-v1",
  };
}

function rank(
  preferences: readonly UserPreferenceEvidence[] = [],
  lensId: "for-you" | "quiet" | "strange" = "for-you",
  inputCandidates = candidates,
) {
  return rankDiscoveries({
    candidates: inputCandidates,
    context: { lensId, location: centre, radiusMeters: 15_000 },
    preferences,
    limit: 8,
  });
}

describe(RANK_VERSION, () => {
  it("cancels saved behavior on unsave without inventing dislike", () => {
    const chosen = candidates[0];
    const saved = {
      discoveryId: chosen.discovery.id,
      eventName: "discovery_saved" as const,
      occurredAt: "2026-09-04T12:00:00Z",
    };
    const score = (
      interactions: import("@/features/recommendations/ranking-contract").RankingInteractionEvidence[],
    ) =>
      rankDiscoveries({
        candidates: [chosen],
        context: { lensId: "for-you", location: centre, radiusMeters: 15_000 },
        interactions,
        limit: 1,
      }).results[0].diagnostics.factorContributions.find(
        (f) => f.factor === "behavior_fit",
      );
    expect(score([saved])?.normalizedValue).toBe(0.82);
    expect(
      score([
        saved,
        { ...saved, eventName: "discovery_unsaved", occurredAt: "2026-09-04T12:01:00Z" },
      ])?.normalizedValue,
    ).toBeNull();
    expect(score([{ ...saved, eventName: "discovery_disliked" }])?.normalizedValue).toBe(
      0.18,
    );
  });
  it("keeps versioned priors centralized and normalized", () => {
    expect(
      Object.values(RANK_CONFIG.baseWeights).reduce((sum, value) => sum + value, 0),
    ).toBeCloseTo(1);
    expect(RANK_CONFIG.onboardingVersion).toBe("vilnius-taste-v1");
  });

  it("is deterministic, bounded, and returns a useful field", () => {
    const first = rank();
    const second = rank();

    expect(first.results.map((result) => result.discovery.id)).toEqual(
      second.results.map((result) => result.discovery.id),
    );
    expect(first.results).toHaveLength(8);
    expect(first.results.every((result) => result.rankVersion === RANK_VERSION)).toBe(true);
    expect(
      first.results.every(
        (result) =>
          result.diagnostics.scoreInternal >= 0 &&
          result.diagnostics.scoreInternal <= 1 &&
          result.reliability >= RANK_CONFIG.evidence.reliabilityFloor &&
          result.reliability <= 1,
      ),
    ).toBe(true);
  });

  it("never lets a high taste score bypass hard eligibility", () => {
    const quietCandidate = candidates.find((item) =>
      item.discovery.traits.includes("quiet"),
    );
    expect(quietCandidate).toBeDefined();
    const blocked = {
      ...quietCandidate!,
      eligibility: { ...quietCandidate!.eligibility, published: false },
    };

    expect(isHardEligible(blocked)).toBe(false);
    expect(
      rank([preference("quiet", 1)], "quiet", [blocked, ...candidates]).results,
    ).not.toEqual(
      expect.arrayContaining([
        expect.objectContaining({ discovery: { id: blocked.discovery.id } }),
      ]),
    );
  });

  it("treats signed preference direction as compatibility evidence", () => {
    const quietTrait = [
      {
        trait: "quiet" as const,
        value: 1,
        confidence: 0.8,
        origin: "curated" as const,
        ruleVersion: "test",
      },
    ];
    const positive = calculateTasteMatch([preference("quiet", 0.8)], quietTrait);
    const weakerPositive = calculateTasteMatch([preference("quiet", 0.4)], quietTrait);
    const negative = calculateTasteMatch([preference("quiet", -0.8)], quietTrait);

    expect(positive?.value).toBeGreaterThan(negative?.value ?? 1);
    expect(positive?.value).toBeGreaterThan(weakerPositive?.value ?? 1);
    expect(positive?.value).toBeCloseTo(0.9);
    expect(negative?.value).toBeCloseTo(0.1);
  });

  it("does not model missing taste as a confirmed neutral score", () => {
    const cold = rank();
    const neutral = rank([preference("quiet", 0)]);
    const coldTaste = cold.results[0].diagnostics.factorContributions.find(
      (factor) => factor.factor === "taste_match",
    );
    const neutralResult = neutral.results.find((result) =>
      result.discovery.traits.includes("quiet"),
    );
    const neutralTaste = neutralResult?.diagnostics.factorContributions.find(
      (factor) => factor.factor === "taste_match",
    );

    expect(coldTaste).toMatchObject({ available: false, normalizedValue: null });
    expect(neutralTaste).toMatchObject({ available: true, normalizedValue: 0.5 });
    expect(
      cold.results[0].diagnostics.factorContributions.reduce(
        (sum, factor) => sum + factor.normalizedWeight,
        0,
      ),
    ).toBeCloseTo(1, 3);
  });

  it("keeps reason codes grounded in the candidate and supplied evidence", () => {
    const preferences = [preference("quiet", 0.9), preference("architectural", 0.8)];
    const results = rank(preferences, "quiet").results;
    for (const result of results) {
      expect(result.reasons.length).toBeGreaterThanOrEqual(1);
      expect(result.reasons.length).toBeLessThanOrEqual(3);
      for (const reason of result.reasonCodes) {
        if (reason.code === "taste_trait_match") {
          expect(result.discovery.traits).toContain(reason.trait);
          expect(
            preferences.find((item) => item.trait === reason.trait)?.value,
          ).toBeGreaterThan(0);
        }
        if (reason.code === "lens_trait_fit") {
          expect(
            reason.traits.every((trait) => result.discovery.traits.includes(trait)),
          ).toBe(true);
        }
      }
    }
  });

  it("applies deterministic category diversity and stable tie breaking", () => {
    const results = rank().results;
    const categoryCounts = new Map<string, number>();
    for (const result of results) {
      categoryCounts.set(
        result.discovery.category,
        (categoryCounts.get(result.discovery.category) ?? 0) + 1,
      );
    }
    expect(Math.max(...categoryCounts.values())).toBeLessThanOrEqual(
      RANK_CONFIG.diversity.maximumPerCategory,
    );

    const tied = candidates.slice(0, 8).map((item) => ({
      ...item,
      distanceMeters: 1_000,
      discovery: { ...item.discovery, category: "culture" as const },
    }));
    expect(rank([], "for-you", tied).results.map((result) => result.discovery.id)).toEqual(
      rank([], "for-you", [...tied].reverse()).results.map((result) => result.discovery.id),
    );
  });

  it("reserves a deterministic exploration slot when eligible supply permits", () => {
    const results = rank(
      [preference("quiet", 0.95), preference("architectural", 0.9)],
      "quiet",
    ).results;

    expect(results.some((result) => result.exploration)).toBe(true);
    expect(
      results
        .filter((result) => result.exploration)
        .every((result) =>
          result.diagnostics.factorContributions.some(
            (factor) =>
              factor.factor === "quality" && (factor.normalizedValue ?? 0) >= 0.75,
          ),
        ),
    ).toBe(true);
  });

  it("keeps an eligible selected discovery in the final field", () => {
    const selectedDiscoveryId = candidates.at(-1)!.discovery.id;
    const run = rankDiscoveries({
      candidates,
      context: { lensId: "for-you", location: centre, radiusMeters: 15_000 },
      limit: 5,
      selectedDiscoveryId,
    });
    expect(run.results.map((result) => result.discovery.id)).toContain(selectedDiscoveryId);
  });

  it("uses distance quantization to resist small-location reorder noise", () => {
    const stable = candidates.slice(0, 10).map((item, index) => ({
      ...item,
      distanceMeters: 1_000 + index * 500,
    }));
    const moved = stable.map((item) => ({
      ...item,
      distanceMeters: item.distanceMeters + 20,
    }));
    expect(
      rank([], "for-you", stable).results.map((result) => result.discovery.id),
    ).toEqual(rank([], "for-you", moved).results.map((result) => result.discovery.id));
  });

  it("changes the discovery world across deterministic review profiles and lenses", () => {
    const quietProfile = RANKING_REVIEW_PROFILES.find(
      (profile) => profile.id === "quiet-architecture",
    )!;
    const experimentalProfile = RANKING_REVIEW_PROFILES.find(
      (profile) => profile.id === "experimental-art",
    )!;
    const quietIds = rank(quietProfile.preferences, "quiet").results.map(
      (result) => result.discovery.id,
    );
    const experimentalIds = rank(experimentalProfile.preferences, "strange").results.map(
      (result) => result.discovery.id,
    );

    expect(quietIds.slice(0, 4)).not.toEqual(experimentalIds.slice(0, 4));
    expect(
      rank(quietProfile.preferences, "quiet").results.map((result) => result.discovery.id),
    ).not.toEqual(
      rank(quietProfile.preferences, "strange").results.map(
        (result) => result.discovery.id,
      ),
    );
  });
});
