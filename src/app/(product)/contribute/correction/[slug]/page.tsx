import { notFound } from "next/navigation";
import { requireCurrentAccount } from "@/features/auth/authorization";
import { SubmissionForm } from "@/features/community/community-ui";
import { loadCommunityCanonicalPlace } from "@/features/community/community-server";
export const dynamic = "force-dynamic";
export const revalidate = 0;
export default async function CorrectionPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  await requireCurrentAccount(`/contribute/correction/${slug}`);
  const place = await loadCommunityCanonicalPlace(slug);
  if (!place) notFound();
  return <SubmissionForm place={place} />;
}
