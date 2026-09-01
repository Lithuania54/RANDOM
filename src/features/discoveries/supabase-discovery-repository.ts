import type { Database } from "@/lib/supabase/database.types";
import {
  DISCOVERY_CATEGORIES,
  DISCOVERY_TRAITS,
  type Discovery,
  type DiscoveryCategory,
  type DiscoveryTrait,
} from "@/features/discoveries/discovery";
import { getDiscoveryMedia } from "@/features/discoveries/discovery-media";
import {
  type DiscoveryRepository,
  type DiscoveryViewport,
  VILNIUS_DISCOVERY_VIEWPORT,
} from "@/features/discoveries/discovery-repository";

export type DiscoveryInViewRow =
  Database["public"]["Functions"]["discoveries_in_view"]["Returns"][number];
export type DiscoveryInViewArgs =
  Database["public"]["Functions"]["discoveries_in_view"]["Args"];

export interface DiscoveryRpcResult {
  data: DiscoveryInViewRow[] | null;
  error: { message: string } | null;
}

export type DiscoveryInViewQuery = (
  args: DiscoveryInViewArgs,
) => Promise<DiscoveryRpcResult>;

type DevelopmentOverlay = Pick<
  Discovery,
  | "communityFlag"
  | "image"
  | "mockRankingEvidence"
  | "moderationState"
  | "provenanceNote"
  | "provenanceType"
  | "publicationState"
  | "traits"
>;

const categories = new Set<string>(DISCOVERY_CATEGORIES);
const traits = new Set<string>(DISCOVERY_TRAITS);

export class SupabaseDiscoveryMappingError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SupabaseDiscoveryMappingError";
  }
}

function assertValue(condition: unknown, message: string): asserts condition {
  if (!condition) throw new SupabaseDiscoveryMappingError(message);
}

function sameStringSet(left: readonly string[], right: readonly string[]): boolean {
  return (
    left.length === right.length &&
    left.every((value) => right.includes(value)) &&
    right.every((value) => left.includes(value))
  );
}

function toOverlayMap(
  discoveries: readonly Discovery[],
): ReadonlyMap<string, DevelopmentOverlay> {
  return new Map(discoveries.map((discovery) => [discovery.id, discovery]));
}

function mapRow(
  row: DiscoveryInViewRow,
  developmentOverlay: ReadonlyMap<string, DevelopmentOverlay>,
): Discovery {
  assertValue(
    categories.has(row.category),
    `Unsupported category ${row.category} for ${row.id}`,
  );
  assertValue(
    row.traits.every((trait) => traits.has(trait)),
    `Unsupported trait returned for ${row.id}`,
  );

  const overlay = developmentOverlay.get(row.id);
  assertValue(overlay, `Missing Stage 4 development overlay for ${row.id}`);
  assertValue(
    sameStringSet(row.traits, overlay.traits),
    `Trait parity mismatch for ${row.id}`,
  );

  const expectedMedia = getDiscoveryMedia({ slug: row.slug } as Discovery);
  assertValue(
    row.photo_asset_path === expectedMedia.src,
    `Photo path mismatch for ${row.id}`,
  );
  assertValue(row.photo_alt_text === expectedMedia.alt, `Photo alt mismatch for ${row.id}`);
  assertValue(
    row.photo_rights_owner === expectedMedia.credit,
    `Photo rights-owner mismatch for ${row.id}`,
  );
  assertValue(
    row.photo_license_code === expectedMedia.license,
    `Photo license mismatch for ${row.id}`,
  );
  assertValue(
    row.photo_source_url === expectedMedia.sourceUrl,
    `Photo source mismatch for ${row.id}`,
  );
  assertValue(
    row.photo_exact_place === expectedMedia.exactPlace,
    `Exact-photo status mismatch for ${row.id}`,
  );

  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    category: row.category as DiscoveryCategory,
    neighborhood: row.neighborhood,
    location: { longitude: row.longitude, latitude: row.latitude },
    officialAddress: row.official_address,
    verificationStatus: "verified",
    coordinateSource: row.coordinate_source,
    sourceUrl: row.source_url,
    secondarySourceUrl: row.secondary_source_url,
    verifiedAt: row.verified_at.slice(0, 10),
    editorialSentence: row.editorial_summary,
    traits: overlay.traits as DiscoveryTrait[],
    provenanceType: overlay.provenanceType,
    provenanceNote: overlay.provenanceNote,
    priceContext: row.price_context as Discovery["priceContext"],
    timeContext: row.time_context as Discovery["timeContext"],
    communityFlag: overlay.communityFlag,
    image: overlay.image,
    moderationState: overlay.moderationState,
    publicationState: overlay.publicationState,
    mockRankingEvidence: overlay.mockRankingEvidence,
  };
}

export class SupabaseDiscoveryRepository implements DiscoveryRepository {
  private readonly developmentOverlay: ReadonlyMap<string, DevelopmentOverlay>;

  constructor(
    private readonly queryInView: DiscoveryInViewQuery,
    acceptedStage4Discoveries: readonly Discovery[],
  ) {
    this.developmentOverlay = toOverlayMap(acceptedStage4Discoveries);
  }

  async listVerifiedDiscoveries(
    viewport: DiscoveryViewport = VILNIUS_DISCOVERY_VIEWPORT,
  ): Promise<Discovery[]> {
    const { data, error } = await this.queryInView({
      p_west: viewport.west,
      p_south: viewport.south,
      p_east: viewport.east,
      p_north: viewport.north,
      p_result_limit: viewport.limit,
    });

    if (error) throw new Error(`Supabase discovery query failed: ${error.message}`);
    assertValue(data, "Supabase discovery query returned no data");

    return data
      .map((row) => mapRow(row, this.developmentOverlay))
      .sort((left, right) => left.id.localeCompare(right.id));
  }
}
