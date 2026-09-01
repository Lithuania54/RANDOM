import { describe, expect, it } from "vitest";

import { verifiedVilniusDiscoveries } from "@/data/seed/vilnius-discoveries";
import { getDiscoveryMedia } from "@/features/discoveries/discovery-media";
import { FixtureDiscoveryRepository } from "@/features/discoveries/fixture-discovery-repository";
import {
  SupabaseDiscoveryMappingError,
  SupabaseDiscoveryRepository,
  type DiscoveryInViewRow,
} from "@/features/discoveries/supabase-discovery-repository";

function rowFromFixture(index = 0): DiscoveryInViewRow {
  const discovery = verifiedVilniusDiscoveries[index];
  const media = getDiscoveryMedia(discovery);
  return {
    canonical_id: "50000000-0000-4000-8000-000000000001",
    category: discovery.category,
    coordinate_source: discovery.coordinateSource,
    distance_m: 0,
    editorial_summary: discovery.editorialSentence,
    id: discovery.id,
    latitude: discovery.location.latitude,
    longitude: discovery.location.longitude,
    name: discovery.name,
    neighborhood: discovery.neighborhood,
    official_address: discovery.officialAddress,
    photo_alt_text: media.alt,
    photo_asset_path: media.src,
    photo_exact_place: media.exactPlace,
    photo_focal_x_percent: 50,
    photo_focal_y_percent: 50,
    photo_license_code: media.license,
    photo_rights_owner: media.credit,
    photo_source_url: media.sourceUrl,
    price_context: discovery.priceContext,
    secondary_source_url: discovery.secondarySourceUrl,
    slug: discovery.slug,
    source_url: discovery.sourceUrl,
    time_context: discovery.timeContext,
    traits: [...discovery.traits].reverse(),
    verification_status: "verified",
    verified_at: `${discovery.verifiedAt}T00:00:00+00:00`,
  };
}

describe("discovery repositories", () => {
  it("keeps the fixture repository behind the shared asynchronous contract", async () => {
    const repository = new FixtureDiscoveryRepository(verifiedVilniusDiscoveries);

    await expect(repository.listVerifiedDiscoveries()).resolves.toEqual(
      verifiedVilniusDiscoveries,
    );
  });

  it("maps a compact Supabase RPC row without changing the Stage 4 domain object", async () => {
    const expected = verifiedVilniusDiscoveries[0];
    const repository = new SupabaseDiscoveryRepository(
      async () => ({ data: [rowFromFixture()], error: null }),
      verifiedVilniusDiscoveries,
    );

    await expect(repository.listVerifiedDiscoveries()).resolves.toEqual([expected]);
  });

  it("fails closed when database traits diverge from the accepted fixture", async () => {
    const row = rowFromFixture();
    row.traits = ["quiet"];
    const repository = new SupabaseDiscoveryRepository(
      async () => ({ data: [row], error: null }),
      verifiedVilniusDiscoveries,
    );

    await expect(repository.listVerifiedDiscoveries()).rejects.toBeInstanceOf(
      SupabaseDiscoveryMappingError,
    );
  });

  it("propagates Supabase RPC failures without falling back silently", async () => {
    const repository = new SupabaseDiscoveryRepository(
      async () => ({ data: null, error: { message: "database unavailable" } }),
      verifiedVilniusDiscoveries,
    );

    await expect(repository.listVerifiedDiscoveries()).rejects.toThrow(
      "Supabase discovery query failed: database unavailable",
    );
  });
});
