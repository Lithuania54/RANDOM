import { notFound } from "next/navigation";
import { ModerationDetailView } from "@/features/community/community-ui";
import {
  loadModerationDetail,
  requireModerator,
} from "@/features/community/community-server";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function ModerateDetailPage({
  params,
}: {
  params: Promise<{ kind: string; id: string }>;
}) {
  const { kind, id } = await params;
  if (kind !== "submission" && kind !== "review" && kind !== "report") notFound();
  await requireModerator(`/moderate/${kind}/${id}`);
  const detail = await loadModerationDetail(kind, id);
  if (!detail) notFound();
  return <ModerationDetailView detail={detail} />;
}
