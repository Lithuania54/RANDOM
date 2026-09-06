import { notFound } from "next/navigation";
import { requireCurrentAccount } from "@/features/auth/authorization";
import { ProposalView } from "@/features/community/community-ui";
import { loadCommunitySubmission } from "@/features/community/community-server";
export const dynamic = "force-dynamic";
export const revalidate = 0;
export default async function ProposalPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  await requireCurrentAccount(`/contribute/proposals/${id}`);
  const submission = await loadCommunitySubmission(id);
  if (!submission) notFound();
  return <ProposalView submission={submission} />;
}
