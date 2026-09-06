import { notFound } from "next/navigation";
import { requireCurrentAccount } from "@/features/auth/authorization";
import { ReviewForm } from "@/features/community/community-ui";
import {
  loadCommunityCanonicalPlace,
  loadCommunityHome,
} from "@/features/community/community-server";
export const dynamic = "force-dynamic";
export const revalidate = 0;
export default async function ReviewPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  await requireCurrentAccount(`/contribute/review/${slug}`);
  const [place, home] = await Promise.all([
    loadCommunityCanonicalPlace(slug),
    loadCommunityHome(),
  ]);
  if (!place) notFound();
  return (
    <ReviewForm
      place={place}
      existing={home.reviews.find((item) => item.place_id === place.id)}
    />
  );
}
