import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { RouteExperience } from "@/features/routes/route-experience";
import { loadAuthoredRoute } from "@/features/routes/route-repository";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const route = await loadAuthoredRoute(slug);
  if (!route) return { title: "Route not found", robots: { index: false } };
  const isEditorial = route.provenance === "editorial";
  return {
    title: route.title,
    description: route.summary,
    alternates: isEditorial ? { canonical: `/routes/${route.slug}` } : undefined,
    robots: isEditorial ? undefined : { index: false },
    openGraph: isEditorial
      ? { title: route.title, description: route.summary, url: `/routes/${route.slug}` }
      : undefined,
  };
}

export default async function AuthoredRoutePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const route = await loadAuthoredRoute(slug);
  if (!route) notFound();
  return <RouteExperience route={route} />;
}
