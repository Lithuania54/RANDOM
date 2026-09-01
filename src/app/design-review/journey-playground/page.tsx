import { notFound } from "next/navigation";

import {
  reviewRequiredVilniusDiscoveries,
  verifiedVilniusDiscoveries,
} from "@/data/seed/vilnius-discoveries";
import {
  JourneyPlaygroundReview,
  type JourneyPaletteId,
  type JourneyReviewView,
} from "@/features/design-review/journey-playground-review";

interface JourneyPlaygroundPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

const reviewViews: JourneyReviewView[] = [
  "all",
  "home-a",
  "home-b",
  "home-c",
  "map",
  "beacons",
  "selected",
  "events",
  "combined",
];

const paletteIds: JourneyPaletteId[] = [
  "bright-journey",
  "printed-atlas",
  "street-playground",
];

function firstValue(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function JourneyPlaygroundPage({
  searchParams,
}: JourneyPlaygroundPageProps) {
  if (process.env.NODE_ENV === "production") notFound();

  const params = await searchParams;
  const viewParam = firstValue(params.view);
  const paletteParam = firstValue(params.palette);
  const view = reviewViews.includes(viewParam as JourneyReviewView)
    ? (viewParam as JourneyReviewView)
    : "all";
  const palette = paletteIds.includes(paletteParam as JourneyPaletteId)
    ? (paletteParam as JourneyPaletteId)
    : "bright-journey";

  return (
    <JourneyPlaygroundReview
      verifiedDiscoveries={verifiedVilniusDiscoveries}
      reviewRequiredDiscoveries={reviewRequiredVilniusDiscoveries}
      initialPalette={palette}
      view={view}
    />
  );
}
