import { notFound } from "next/navigation";
import { getCurrentAccount } from "@/features/auth/authorization";
import { findCanonicalDiscovery } from "@/features/discoveries/canonical-discovery-repository";
import { DiscoveryPage } from "@/features/saved-places/discovery-page";
import { loadSavedSnapshot } from "@/features/saved-places/saved-repository";

export const dynamic = "force-dynamic";
export default async function CanonicalDiscoveryPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ save?: string }>;
}) {
  const { slug } = await params;
  const [discovery, account, query] = await Promise.all([
    findCanonicalDiscovery(slug),
    getCurrentAccount(),
    searchParams,
  ]);
  if (!discovery) notFound();
  const snapshot = await loadSavedSnapshot(account?.id ?? null, [discovery.id]);
  return (
    <DiscoveryPage
      discovery={discovery}
      snapshot={snapshot}
      authenticated={Boolean(account)}
      saveReady={query.save === "ready"}
    />
  );
}
