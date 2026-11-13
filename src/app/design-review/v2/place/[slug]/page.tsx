import { notFound } from "next/navigation";

import {
  findPhase2TPlace,
  phase2TReviewPlaces,
} from "@/features/design-redesign-v2/phase2t-review-data";
import { V2PlaceDetail } from "@/features/design-redesign-v2/v2-place-detail";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export default async function V2PlacePage({ params }: PageProps) {
  if (process.env.NODE_ENV === "production") notFound();
  const { slug } = await params;
  const discovery = findPhase2TPlace(slug);
  if (!discovery) notFound();
  const currentIndex = phase2TReviewPlaces.findIndex((place) => place.id === discovery.id);
  const next = phase2TReviewPlaces[(currentIndex + 1) % phase2TReviewPlaces.length];
  return <V2PlaceDetail discovery={discovery} next={next} />;
}
