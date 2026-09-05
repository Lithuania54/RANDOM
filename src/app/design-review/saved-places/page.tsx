import { notFound } from "next/navigation";
import { verifiedVilniusDiscoveries } from "@/data/seed/vilnius-discoveries";
import { SavedReview } from "@/features/saved-places/saved-review";
import { SavedAccount } from "@/features/saved-places/saved-account";
export const dynamic = "force-dynamic";
export default async function SavedPlacesReview({
  searchParams,
}: {
  searchParams: Promise<{ view?: string }>;
}) {
  if (process.env.NODE_ENV === "production") notFound();
  const { view } = await searchParams;
  if (view === "populated" || view === "empty") {
    const discoveries = view === "empty" ? [] : verifiedVilniusDiscoveries.slice(0, 2);
    return (
      <SavedAccount
        discoveries={discoveries}
        snapshot={{
          ids: discoveries.map((d) => d.id),
          status: "ready",
          readMs: 0,
          ownerKey: "development-specimen",
        }}
        specimen
      />
    );
  }
  return <SavedReview />;
}
