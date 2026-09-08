import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CommunityContext } from "@/features/community/community-context";
import {
  loadCommunityCanonicalPlace,
  loadCommunityPlace,
} from "@/features/community/community-server";
import { getCurrentAccount } from "@/features/auth/authorization";
import { findCanonicalDiscovery } from "@/features/discoveries/canonical-discovery-repository";
import { DiscoveryPage } from "@/features/saved-places/discovery-page";
import { loadSavedSnapshot } from "@/features/saved-places/saved-repository";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const discovery = await findCanonicalDiscovery(slug);
  if (!discovery) return { title: "Place not found", robots: { index: false } };
  return {
    title: discovery.name,
    description: discovery.editorialSentence,
    alternates: { canonical: `/discoveries/${discovery.slug}` },
    openGraph: {
      title: discovery.name,
      description: discovery.editorialSentence,
      url: `/discoveries/${discovery.slug}`,
    },
  };
}

async function DiscoveryCommunity({ slug }: { slug: string }) {
  // Community availability must not take the canonical detail or Save controls down.
  const result = await loadDiscoveryCommunity(slug);
  if (!result)
    return (
      <p role="status">
        Community evidence is temporarily unavailable. The editorial record remains
        available above.
      </p>
    );
  return <CommunityContext place={result.place} community={result.community} />;
}

async function loadDiscoveryCommunity(slug: string) {
  try {
    const place = await loadCommunityCanonicalPlace(slug);
    if (!place) return null;
    const community = await loadCommunityPlace(place.id);
    return { place, community };
  } catch {
    return null;
  }
}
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
    >
      <Suspense fallback={<p role="status">Loading community context…</p>}>
        <DiscoveryCommunity slug={slug} />
      </Suspense>
    </DiscoveryPage>
  );
}
