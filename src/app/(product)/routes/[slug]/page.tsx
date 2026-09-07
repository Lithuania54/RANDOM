import { notFound } from "next/navigation";

import { RouteExperience } from "@/features/routes/route-experience";
import { loadAuthoredRoute } from "@/features/routes/route-repository";

export const dynamic = "force-dynamic";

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
