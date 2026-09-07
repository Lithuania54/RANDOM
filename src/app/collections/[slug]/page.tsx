import { notFound } from "next/navigation";
import { PublicCollection } from "@/features/collections/collection-ui";
import { loadPublicCollection } from "@/features/collections/collection-repository";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function CollectionPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const collection = await loadPublicCollection(slug).catch(() => null);
  if (!collection || collection.status !== "active") notFound();
  return <PublicCollection collection={collection} />;
}
