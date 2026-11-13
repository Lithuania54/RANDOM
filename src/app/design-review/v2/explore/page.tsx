import { notFound } from "next/navigation";

import { phase2TReviewPlaces } from "@/features/design-redesign-v2/phase2t-review-data";
import { V2Explore } from "@/features/design-redesign-v2/v2-explore";
import { isLensId } from "@/features/discoveries/discovery";
import { rankMockDiscoveries } from "@/features/recommendations/mock-ranking";

interface PageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function V2ExplorePage({ searchParams }: PageProps) {
  if (process.env.NODE_ENV === "production") notFound();
  const params = await searchParams;
  const requestedLens = first(params.lens);
  const activeLens = isLensId(requestedLens) ? requestedLens : "for-you";
  const cityPlaces = phase2TReviewPlaces;
  const recommendations = rankMockDiscoveries(cityPlaces, activeLens, 9);
  const requestedSelection = first(params.selected);
  const initialSelectedId =
    cityPlaces.find((discovery) => discovery.slug === requestedSelection)?.id ?? null;
  return (
    <V2Explore
      recommendations={recommendations}
      cityPlaces={cityPlaces}
      activeLens={activeLens}
      initialSelectedId={initialSelectedId}
    />
  );
}
