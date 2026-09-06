import { requireCurrentAccount } from "@/features/auth/authorization";
import { SubmissionForm } from "@/features/community/community-ui";
import {
  loadCommunityCanonicalPlaces,
  loadCommunityHome,
} from "@/features/community/community-server";
export const dynamic = "force-dynamic";
export const revalidate = 0;
export default async function NewContributionPage() {
  await requireCurrentAccount("/contribute/new");
  const [places, home] = await Promise.all([
    loadCommunityCanonicalPlaces(),
    loadCommunityHome(),
  ]);
  return (
    <SubmissionForm
      duplicateCandidates={[
        ...places.map((place) => ({
          id: place.id,
          name: place.name,
          longitude: place.longitude,
          latitude: place.latitude,
          href: `/discoveries/${place.slug}`,
        })),
        ...home.proposals.map((proposal) => ({
          id: proposal.id,
          name: proposal.proposed_fields.name ?? "Unnamed community proposal",
          longitude: proposal.longitude,
          latitude: proposal.latitude,
          href: `/contribute/proposals/${proposal.id}`,
        })),
      ]}
    />
  );
}
