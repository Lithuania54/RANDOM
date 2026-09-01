import type { Discovery, LensId } from "@/features/discoveries/discovery";
import { hasExactDiscoveryMedia } from "@/features/discoveries/discovery-media";
import {
  rankMockDiscoveries,
  type RankedDiscovery,
} from "@/features/recommendations/mock-ranking";

export const AUTHORED_VILNIUS_JOURNEY_STOP_IDS = [
  "vno-004",
  "vno-002",
  "vno-010",
  "vno-011",
] as const;

export const AUTHORED_VILNIUS_JOURNEY = {
  id: "vilnius-first-line",
  title: "A line through four versions of Vilnius",
  summary:
    "A former prison, a contemporary museum, a riverside art incubator, and a garden ending.",
  navigationClaim: "authored-geographic-connector",
  stopIds: AUTHORED_VILNIUS_JOURNEY_STOP_IDS,
} as const;

function verifiedMediaDiscoveries(discoveries: readonly Discovery[]): Discovery[] {
  return discoveries.filter(
    (discovery) =>
      discovery.verificationStatus === "verified" && hasExactDiscoveryMedia(discovery),
  );
}

export function getAuthoredJourneyStops(
  discoveries: readonly Discovery[],
  lensId: LensId,
): RankedDiscovery[] {
  const ranked = rankMockDiscoveries(
    verifiedMediaDiscoveries(discoveries),
    lensId,
    discoveries.length,
  );
  const rankedById = new Map(ranked.map((discovery) => [discovery.id, discovery]));

  return AUTHORED_VILNIUS_JOURNEY_STOP_IDS.flatMap((id) => {
    const discovery = rankedById.get(id);
    return discovery ? [discovery] : [];
  });
}

export function getProductionMapCandidates(
  discoveries: readonly Discovery[],
  lensId: LensId,
  mode: "browse" | "journey",
  selectedId: string | null,
  limit = 8,
): RankedDiscovery[] {
  const eligible = verifiedMediaDiscoveries(discoveries);
  const ranked = rankMockDiscoveries(eligible, lensId, eligible.length);
  const journeyStops = getAuthoredJourneyStops(eligible, lensId);
  const ordered = mode === "journey" ? [...journeyStops, ...ranked] : ranked;
  const unique = [
    ...new Map(ordered.map((discovery) => [discovery.id, discovery])).values(),
  ];
  const selected = ranked.find((discovery) => discovery.id === selectedId);
  let candidates = unique.slice(0, limit);

  if (selected && !candidates.some((discovery) => discovery.id === selected.id)) {
    candidates =
      candidates.length < limit
        ? [...candidates, selected]
        : [...candidates.slice(0, Math.max(0, limit - 1)), selected];
  }

  return candidates.map((discovery, index) => ({
    ...discovery,
    demoRank: index + 1,
  }));
}
