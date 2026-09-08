import type { Metadata } from "next";

import type { LensId } from "@/features/discoveries/discovery";
import { getCurrentAccount } from "@/features/auth/authorization";
import { isLensId } from "@/features/discoveries/discovery";
import { ExploreExperience } from "@/features/explore/explore-experience";
import type { ExploreMode } from "@/features/explore/explore-experience";
import { createExploreRankingBundle } from "@/features/recommendations/recommendation-server";
import { loadSavedSnapshot } from "@/features/saved-places/saved-repository";
import type { MapLightPreset } from "@/features/world/mapbox-spatial-model";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Explore Vilnius",
  description: "Ranked Vilnius places with local context and a semantic list alternative.",
  alternates: { canonical: "/explore" },
};

interface ExplorePageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function firstValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function ExplorePage({ searchParams }: ExplorePageProps) {
  const params = await searchParams;
  const lensParam = firstValue(params.lens);
  const selectedSlug = firstValue(params.selected);
  const viewParam = firstValue(params.view);
  const modeParam = firstValue(params.mode);
  const lightParam = firstValue(params.light);
  const simulatePreferenceFailure =
    process.env.NODE_ENV !== "production" &&
    firstValue(params.rankFailure) === "preferences";
  const [rankingBundle, account] = await Promise.all([
    createExploreRankingBundle(selectedSlug, { simulatePreferenceFailure }),
    getCurrentAccount(),
  ]);
  const allRankedDiscoveries = [
    ...rankingBundle.journeyStops,
    ...Object.values(rankingBundle.rankedByLens).flat(),
  ];
  const initialLens: LensId = isLensId(lensParam) ? lensParam : "for-you";
  const savedSnapshot = await loadSavedSnapshot(
    account?.id ?? null,
    allRankedDiscoveries.map((discovery) => discovery.id),
  );
  const initialSelectedId =
    allRankedDiscoveries.find((discovery) => discovery.slug === selectedSlug)?.id ?? null;
  const initialView = viewParam === "list" ? "list" : "world";
  const initialMode: ExploreMode = modeParam === "journey" ? "journey" : "browse";
  const initialLightPreset: MapLightPreset =
    lightParam === "dawn" || lightParam === "dusk" || lightParam === "night"
      ? lightParam
      : "day";

  return (
    <ExploreExperience
      initialSaved={savedSnapshot}
      saveReady={firstValue(params.save) === "ready"}
      journey={rankingBundle.journey}
      journeyStops={rankingBundle.journeyStops}
      rankedByLens={rankingBundle.rankedByLens}
      rankVersion={rankingBundle.rankVersion}
      rankingSource={rankingBundle.source}
      personalizationStatus={rankingBundle.personalizationStatus}
      initialLens={initialLens}
      initialSelectedId={initialSelectedId}
      initialView={initialView}
      initialMode={initialMode}
      initialLightPreset={initialLightPreset}
      accountDisplayName={account?.displayName ?? null}
    />
  );
}
