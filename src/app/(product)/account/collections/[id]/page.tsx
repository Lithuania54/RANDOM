import { notFound } from "next/navigation";
import { requireCurrentAccount } from "@/features/auth/authorization";
import { CollectionManager } from "@/features/collections/collection-ui";
import {
  loadOwnedCollection,
  loadSelectableCanonicalPlaces,
} from "@/features/collections/collection-repository";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function AccountCollectionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  await requireCurrentAccount(`/account/collections/${id}`);
  const [collection, places] = await Promise.all([
    loadOwnedCollection(id),
    loadSelectableCanonicalPlaces(),
  ]);
  if (!collection || !collection.isOwner) notFound();
  return <CollectionManager collection={collection} places={places} />;
}
