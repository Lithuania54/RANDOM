import { requireCurrentAccount } from "@/features/auth/authorization";
import { loadCanonicalDiscoveries } from "@/features/discoveries/canonical-discovery-repository";
import { loadSavedSnapshot } from "@/features/saved-places/saved-repository";
import { SavedAccount } from "@/features/saved-places/saved-account";

export const dynamic = "force-dynamic";
export default async function SavedPage() {
  const account = await requireCurrentAccount("/account/saved");
  const [snapshot, discoveries] = await Promise.all([
    loadSavedSnapshot(account.id),
    loadCanonicalDiscoveries().catch(() => null),
  ]);
  return (
    <SavedAccount
      snapshot={discoveries ? snapshot : { ...snapshot, status: "unavailable" }}
      discoveries={discoveries ?? []}
    />
  );
}
