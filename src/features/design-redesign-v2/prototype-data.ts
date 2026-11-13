import type { Discovery, LensId } from "@/features/discoveries/discovery";
import { DISCOVERY_LENSES } from "@/features/recommendations/lenses";

export const V2_BASE_PATH = "/design-review/v2";

export const V2_CHAPTERS = [
  { number: "01", label: "Explore", href: `${V2_BASE_PATH}/explore` },
  { number: "02", label: "Places", href: `${V2_BASE_PATH}/vilnius` },
  { number: "03", label: "Events", href: `${V2_BASE_PATH}/events` },
  { number: "04", label: "Contribute", href: `${V2_BASE_PATH}/contribute` },
] as const;

export const V2_LENSES = DISCOVERY_LENSES.map(({ id, label, cue }) => ({
  id,
  label,
  cue,
}));

export const V2_CATEGORY_FILTERS = [
  "art",
  "architecture",
  "culture",
  "food",
  "history",
  "nature",
  "viewpoint",
  "walk",
] as const;

export const V2_TRAIT_FILTERS = [
  "architectural",
  "art-led",
  "atmospheric",
  "experimental",
  "historic",
  "local",
  "outdoor",
  "quiet",
  "unexpected",
] as const;

export const BEYOND_THE_POSTCARD_SLUGS = [
  "contemporary-art-centre-q20504412",
  "mo-museum-q16464897",
  "puckoriai-exposure-q12670627",
  "paneriai-sculpture-park-q17095068",
  "markuciai-manor-q4263836",
  "uzupis-art-incubator",
  "bastion-of-vilnius-defensive-wall",
] as const;

export const FOUR_VERSIONS_IDS = ["vno-004", "vno-002", "vno-010", "vno-011"];

export function findDiscovery(
  discoveries: readonly Discovery[],
  slug: string,
): Discovery | undefined {
  return discoveries.find((discovery) => discovery.slug === slug);
}

export function getEditorialEdition<T extends { slug: string }>(
  discoveries: readonly T[],
): T[] {
  const bySlug = new Map(discoveries.map((discovery) => [discovery.slug, discovery]));
  return BEYOND_THE_POSTCARD_SLUGS.flatMap((slug) => {
    const discovery = bySlug.get(slug);
    return discovery ? [discovery] : [];
  });
}

export function getFourVersions(discoveries: readonly Discovery[]): Discovery[] {
  const byId = new Map(discoveries.map((discovery) => [discovery.id, discovery]));
  return FOUR_VERSIONS_IDS.flatMap((id) => {
    const discovery = byId.get(id);
    return discovery ? [discovery] : [];
  });
}

export function lensHref(lens: LensId): string {
  return `${V2_BASE_PATH}/explore?lens=${lens}`;
}
