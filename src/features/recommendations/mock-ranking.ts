import type { Discovery, DiscoveryTrait, LensId } from "@/features/discoveries/discovery";
import { getDiscoveryLens } from "@/features/recommendations/lenses";

export interface RankedDiscovery extends Discovery {
  demoRank: number;
  demoRelevance: number;
  demoReason: string;
  demoReasons: string[];
}

const reasonCopy: Record<DiscoveryTrait, string> = {
  active: "movement and an open-air route",
  architectural: "architecture with a strong sense of place",
  "art-led": "art encountered through the city",
  atmospheric: "an atmosphere that rewards lingering",
  experimental: "an unconventional cultural setting",
  "food-led": "a food-led local stop",
  historic: "history that remains visible in the setting",
  local: "a more local reading of Vilnius",
  "night-friendly": "an evening-friendly context",
  outdoor: "time outdoors and room to wander",
  quiet: "a quieter pace away from the obvious route",
  social: "a sociable setting with shared energy",
  unexpected: "a discovery just outside the expected path",
};

function scoreDiscovery(discovery: Discovery, lensId: LensId): number {
  const lens = getDiscoveryLens(lensId);
  const directAffinity = discovery.mockRankingEvidence.lensAffinity[lensId] ?? 0.35;
  const traitMatches = lens.preferredTraits.filter((trait) =>
    discovery.traits.includes(trait),
  ).length;
  const timeBoost =
    lensId === "tonight" &&
    (discovery.timeContext === "evening" || discovery.timeContext === "scheduled")
      ? 0.08
      : 0;

  return Math.min(
    0.99,
    discovery.mockRankingEvidence.baseRelevance * 0.58 +
      directAffinity * 0.32 +
      traitMatches * 0.035 +
      timeBoost,
  );
}

function buildReasons(discovery: Discovery, lensId: LensId): string[] {
  const lens = getDiscoveryLens(lensId);
  const orderedTraits = [
    ...lens.preferredTraits.filter((trait) => discovery.traits.includes(trait)),
    ...discovery.traits,
  ];
  const uniqueTraits = [...new Set(orderedTraits)].slice(0, 3);

  return uniqueTraits.map((trait) => reasonCopy[trait]);
}

export function rankMockDiscoveries(
  discoveries: readonly Discovery[],
  lensId: LensId,
  limit = 9,
): RankedDiscovery[] {
  return discoveries
    .map((discovery) => {
      const demoReasons = buildReasons(discovery, lensId);
      return {
        ...discovery,
        demoRelevance: scoreDiscovery(discovery, lensId),
        demoReason: demoReasons[0],
        demoReasons,
      };
    })
    .sort(
      (left, right) =>
        right.demoRelevance - left.demoRelevance || left.slug.localeCompare(right.slug),
    )
    .slice(0, limit)
    .map((discovery, index) => ({ ...discovery, demoRank: index + 1 }));
}

export function formatDemoRelevance(
  value: number,
): "strong" | "considered" | "exploratory" {
  if (value >= 0.82) return "strong";
  if (value >= 0.68) return "considered";
  return "exploratory";
}
