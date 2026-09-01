import "server-only";

import { verifiedVilniusDiscoveries } from "@/data/seed/vilnius-discoveries";
import type { DiscoveryRepository } from "@/features/discoveries/discovery-repository";
import { FixtureDiscoveryRepository } from "@/features/discoveries/fixture-discovery-repository";
import { SupabaseDiscoveryRepository } from "@/features/discoveries/supabase-discovery-repository";
import { createSupabaseServerDiscoveryRpc } from "@/lib/supabase/server-client";

export function createServerDiscoveryRepository(): DiscoveryRepository {
  const configuredRepository = process.env.DISCOVERY_REPOSITORY ?? "fixtures";

  if (configuredRepository === "fixtures") {
    return new FixtureDiscoveryRepository(verifiedVilniusDiscoveries);
  }

  if (configuredRepository !== "supabase") {
    throw new Error(`Unsupported DISCOVERY_REPOSITORY value: ${configuredRepository}`);
  }

  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "The Supabase discovery repository switch is development-only in Stage 5.",
    );
  }

  return new SupabaseDiscoveryRepository(
    createSupabaseServerDiscoveryRpc(),
    verifiedVilniusDiscoveries,
  );
}
