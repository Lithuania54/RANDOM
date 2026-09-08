import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PublicCollection } from "@/features/collections/collection-ui";
import { loadPublicCollection } from "@/features/collections/collection-repository";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const collection = await loadPublicCollection(slug);
  if (!collection || collection.status !== "active")
    return { title: "Collection not found", robots: { index: false } };
  return {
    title: collection.title,
    description: collection.description,
    alternates: { canonical: `/collections/${collection.slug}` },
    openGraph: {
      title: collection.title,
      description: collection.description,
      url: `/collections/${collection.slug}`,
    },
  };
}

export default async function CollectionPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const collection = await loadPublicCollection(slug);
  if (!collection || collection.status !== "active") notFound();
  return <PublicCollection collection={collection} />;
}
