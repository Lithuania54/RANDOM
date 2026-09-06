import { notFound } from "next/navigation";
import { requireCurrentAccount } from "@/features/auth/authorization";
import { ReportForm } from "@/features/community/community-ui";
import { isCommunityId } from "@/features/community/community-validation";
export const dynamic = "force-dynamic";
export const revalidate = 0;
export default async function ReportPage({
  searchParams,
}: {
  searchParams: Promise<{ kind?: string; id?: string }>;
}) {
  const query = await searchParams;
  const kind = query.kind;
  const id = query.id;
  if (
    (kind !== "place" && kind !== "review" && kind !== "submission") ||
    !isCommunityId(id)
  )
    notFound();
  await requireCurrentAccount(
    `/contribute/report?kind=${kind}&id=${encodeURIComponent(id)}`,
  );
  return <ReportForm kind={kind} id={id} />;
}
