import { notFound } from "next/navigation";

import { requireCurrentAccount } from "@/features/auth/authorization";
import { SubmissionForm } from "@/features/community/community-ui";
import {
  loadCommunityCanonicalPlaces,
  loadCommunitySubmission,
} from "@/features/community/community-server";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function EditProposalPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  await requireCurrentAccount(`/contribute/proposals/${id}/edit`);
  const submission = await loadCommunitySubmission(id);
  if (!submission || !submission.is_owner) notFound();
  if (submission.state !== "draft" && submission.state !== "needs_changes") notFound();
  const places = submission.target_place_id ? await loadCommunityCanonicalPlaces() : [];
  const place = places.find((candidate) => candidate.id === submission.target_place_id);
  if (submission.target_place_id && !place) notFound();
  return <SubmissionForm place={place} submission={submission} />;
}
