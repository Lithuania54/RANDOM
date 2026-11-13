import { notFound } from "next/navigation";

import { phase2TReviewPlaces } from "@/features/design-redesign-v2/phase2t-review-data";
import { V2Places } from "@/features/design-redesign-v2/v2-places";
import { DISCOVERY_TRAITS, type DiscoveryTrait } from "@/features/discoveries/discovery";

interface PageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function V2VilniusPage({ searchParams }: PageProps) {
  if (process.env.NODE_ENV === "production") notFound();
  const params = await searchParams;
  const requestedTrait = first(params.trait);
  const initialTrait = DISCOVERY_TRAITS.includes(requestedTrait as DiscoveryTrait)
    ? (requestedTrait as DiscoveryTrait)
    : undefined;
  return (
    <V2Places
      discoveries={phase2TReviewPlaces}
      initialCategory={first(params.category)}
      initialTrait={initialTrait}
      editorialEdition={first(params.edition) === "beyond-the-postcard"}
    />
  );
}
