import { notFound } from "next/navigation";

import { phase2TReviewPlaces } from "@/features/design-redesign-v2/phase2t-review-data";
import { V2Home } from "@/features/design-redesign-v2/v2-home";

export default function V2HomePage() {
  if (process.env.NODE_ENV === "production") notFound();
  const featuredNames = new Set([
    "Džiaugsmas",
    "Lokys",
    "Pūčkoriai Exposure",
    "Bernardine Garden",
    "Lukiškės Prison 2.0",
  ]);
  const featured = phase2TReviewPlaces.filter((place) => featuredNames.has(place.name));
  if (featured.length !== featuredNames.size) notFound();
  return <V2Home discoveries={featured} />;
}
