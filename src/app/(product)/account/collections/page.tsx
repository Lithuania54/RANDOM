import { requireCurrentAccount } from "@/features/auth/authorization";
import { AccountCollections } from "@/features/collections/collection-ui";
import { loadAccountCollections } from "@/features/collections/collection-repository";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function AccountCollectionsPage() {
  await requireCurrentAccount("/account/collections");
  const collections = await loadAccountCollections();
  return <AccountCollections collections={collections} />;
}
