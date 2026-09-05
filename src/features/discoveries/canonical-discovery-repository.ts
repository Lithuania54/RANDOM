import "server-only";
import { cache } from "react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { mapCanonicalDiscovery, validDiscoverySlug } from "./canonical-discovery";

// Request-local deduplication only. Never shared across accounts or deployments.
// This bounded V1 repository covers the 26-place canonical Vilnius corpus.
export const loadCanonicalDiscoveries = cache(async () => {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("discoveries_near", {
    p_longitude: 25.2837,
    p_latitude: 54.6848,
    p_radius_m: 50_000,
    p_result_limit: 100,
  });
  if (error || !data) throw new Error("Discovery details are temporarily unavailable.");
  return data.map(mapCanonicalDiscovery);
});

export async function findCanonicalDiscovery(slug: string) {
  if (!validDiscoverySlug(slug)) return null;
  return (
    (await loadCanonicalDiscoveries()).find((discovery) => discovery.slug === slug) ?? null
  );
}
