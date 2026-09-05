import type { Discovery } from "@/features/discoveries/discovery";

export interface DiscoveryMedia {
  src: string;
  alt: string;
  credit: string;
  sourceUrl: string;
  license: string;
  exactPlace: boolean;
  objectPosition?: string;
}

const mediaBySlug: Partial<Record<string, DiscoveryMedia>> = {
  "lukiskes-prison-2": {
    src: "/images/editorial-earth/lukiskes-prison.jpg",
    alt: "The brick exterior of Lukiškės Prison in Vilnius",
    credit: "Juliux / Wikimedia Commons",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Luki%C5%A1k%C4%97s_Prison.jpg",
    license: "CC BY-SA 3.0",
    exactPlace: true,
    objectPosition: "50% 48%",
  },
  "bernardine-garden": {
    src: "/images/editorial-earth/bernardine-garden.jpg",
    alt: "The Vilnia River passing through Bernardine Garden in Vilnius",
    credit: "August5221 / Wikimedia Commons",
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:Vilnios_up%C4%97s_atkarpa_Bernardin%C5%B3_sode_Vilniuje.jpg",
    license: "CC0",
    exactPlace: true,
    objectPosition: "50% 54%",
  },
  "national-gallery-of-art": {
    src: "/images/editorial-earth/national-gallery.jpg",
    alt: "The National Gallery of Art in Vilnius",
    credit: "Šarūnas Burdulis / Wikimedia Commons",
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:EU_flags_next_to_national_art_gallery,_Vilnius,_Lithuania_presidency.jpg",
    license: "CC BY-SA 2.0",
    exactPlace: true,
  },
  "vilnius-university-courtyards": {
    src: "/images/editorial-earth/vilnius-university.jpg",
    alt: "M. K. Sarbievijus Courtyard at Vilnius University",
    credit: "Diliff / Wikimedia Commons",
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:Vilnius_University_M._K._Sarbievijus_Courtyard,_Vilnius,_Lithuania_-_Diliff.jpg",
    license: "CC BY-SA 3.0",
    exactPlace: true,
    objectPosition: "50% 60%",
  },
  "zverynas-wooden-streets": {
    src: "/images/editorial-earth/zverynas-wooden-house.jpg",
    alt: "A wooden house in Žvėrynas, Vilnius",
    credit: "Žemėpatis / Wikimedia Commons",
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:Wooden_house_in_%C5%BDv%C4%97rynas,_Vilnius.jpg",
    license: "CC BY-SA 4.0",
    exactPlace: true,
  },
  "mo-museum": {
    src: "/images/editorial-earth/mo-museum.jpg",
    alt: "The white geometric exterior of MO Museum in Vilnius",
    credit: "Felix Winkelnkemper / Wikimedia Commons",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Mo_Museum,_Vilnius.jpg",
    license: "CC BY 2.0",
    exactPlace: true,
  },
  "uzupis-art-incubator": {
    src: "/images/editorial-earth/uzupis-art-incubator.jpg",
    alt: "The entrance to Užupis Art Incubator in Vilnius",
    credit: "Umnik / Wikimedia Commons",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Uzhupis_art_incubator.JPG",
    license: "CC0 1.0",
    exactPlace: true,
    objectPosition: "50% 48%",
  },
  "energy-and-technology-museum": {
    src: "/images/editorial-earth/energy-museum.jpg",
    alt: "The brick exterior of the Energy and Technology Museum in Vilnius",
    credit: "Хомелка / Wikimedia Commons",
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:Vilnius_Energy_and_Technology_Museum_01.JPG",
    license: "CC BY-SA 3.0",
    exactPlace: true,
  },
  "hales-market": {
    src: "/images/editorial-earth/hales-market.jpg",
    alt: "The historic Halės Market building in Vilnius",
    credit: "holmsius / Wikimedia Commons",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Hales_Market_-_panoramio.jpg",
    license: "CC BY 3.0",
    exactPlace: true,
  },
  "bastion-of-vilnius-defensive-wall": {
    src: "/images/editorial-earth/vilnius-bastion.jpg",
    alt: "The Bastion of the Vilnius Defensive Wall",
    credit: "Abdeaitali / Wikimedia Commons",
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:Bastion_of_the_Vilnius_Defensive_Wall.jpg",
    license: "CC BY-SA 4.0",
    exactPlace: true,
    objectPosition: "50% 58%",
  },
};

const neutralStudyMedia: DiscoveryMedia = {
  src: "/images/editorial-earth/lukiskes-prison.jpg",
  alt: "Neutral Vilnius architectural photograph; place-specific photography is pending",
  credit: "Juliux / Wikimedia Commons",
  sourceUrl: "https://commons.wikimedia.org/wiki/File:Luki%C5%A1k%C4%97s_Prison.jpg",
  license: "CC BY-SA 3.0",
  exactPlace: false,
  objectPosition: "50% 48%",
};

export function getDiscoveryMedia(discovery: Discovery): DiscoveryMedia {
  return mediaBySlug[discovery.slug] ?? neutralStudyMedia;
}

export function hasExactDiscoveryMedia(discovery: Discovery): boolean {
  return (
    (discovery.media === undefined ? mediaBySlug[discovery.slug] : discovery.media)
      ?.exactPlace === true
  );
}

export const MEDIA_POLICY_VERSION = "vilnius-media-v2";

// Stage 9 editorial approval: these audited places may use the field-note composition.
// This is an explicit allowlist, not automatic approval of future/unknown records.
const approvedFieldNotes = new Set([
  "vno-001",
  "vno-002",
  "vno-003",
  "vno-004",
  "vno-005",
  "vno-006",
  "vno-007",
  "vno-008",
  "vno-009",
  "vno-010",
  "vno-011",
  "vno-013",
  "vno-014",
  "vno-015",
  "vno-016",
  "vno-017",
  "vno-020",
  "vno-021",
  "vno-023",
  "vno-024",
  "vno-025",
  "vno-027",
  "vno-029",
  "vno-030",
  "vno-031",
  "vno-033",
]);

export type DiscoveryPresentation =
  | { kind: "exact-photo" | "contextual-photo"; media: DiscoveryMedia }
  | { kind: "intentional-no-photo"; approved: boolean };

export function getDiscoveryPresentation(discovery: Discovery): DiscoveryPresentation {
  const media =
    discovery.media === undefined ? mediaBySlug[discovery.slug] : discovery.media;
  // Legacy neutral study photography is retained only in historical seed evidence.
  if (media?.exactPlace) return { kind: "exact-photo", media };
  return { kind: "intentional-no-photo", approved: approvedFieldNotes.has(discovery.id) };
}

export function hasApprovedDiscoveryPresentation(discovery: Discovery): boolean {
  return hasExactDiscoveryMedia(discovery) || approvedFieldNotes.has(discovery.id);
}
