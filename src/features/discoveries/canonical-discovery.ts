import { verifiedVilniusDiscoveries } from "@/data/seed/vilnius-discoveries";
import {
  DISCOVERY_CATEGORIES,
  DISCOVERY_TRAITS,
  type Discovery,
  type DiscoveryCategory,
  type DiscoveryTrait,
} from "./discovery";
import type { Database } from "@/lib/supabase/database.types";

export type CanonicalDiscoveryRow =
  Database["public"]["Functions"]["discoveries_near"]["Returns"][number];
const fixtures = new Map(
  verifiedVilniusDiscoveries.map((discovery) => [discovery.id, discovery]),
);
export function mapCanonicalDiscovery(row: CanonicalDiscoveryRow): Discovery {
  const fixture = fixtures.get(row.id);
  if (
    !fixture ||
    !DISCOVERY_CATEGORIES.includes(row.category as DiscoveryCategory) ||
    !row.traits.every((trait) => DISCOVERY_TRAITS.includes(trait as DiscoveryTrait))
  )
    throw new Error("Unsupported canonical discovery");
  return {
    ...fixture,
    media:
      row.photo_asset_path &&
      row.photo_alt_text &&
      row.photo_source_url &&
      row.photo_rights_owner &&
      row.photo_license_code
        ? {
            src: row.photo_asset_path,
            alt: row.photo_alt_text,
            sourceUrl: row.photo_source_url,
            credit: row.photo_rights_owner,
            license: row.photo_license_code,
            exactPlace: row.photo_exact_place === true,
            objectPosition: `${row.photo_focal_x_percent ?? 50}% ${row.photo_focal_y_percent ?? 50}%`,
          }
        : null,
    name: row.name,
    slug: row.slug,
    category: row.category as DiscoveryCategory,
    neighborhood: row.neighborhood,
    location: { longitude: row.longitude, latitude: row.latitude },
    officialAddress: row.official_address,
    editorialSentence: row.editorial_summary,
    traits: row.traits as DiscoveryTrait[],
    priceContext: row.price_context as Discovery["priceContext"],
    timeContext: row.time_context as Discovery["timeContext"],
    coordinateSource: row.coordinate_source,
    sourceUrl: row.source_url,
    secondarySourceUrl: row.secondary_source_url,
    verifiedAt: row.verified_at.slice(0, 10),
    verificationStatus: "verified",
  };
}

export function validDiscoverySlug(slug: string): boolean {
  return slug.length <= 160 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug);
}
