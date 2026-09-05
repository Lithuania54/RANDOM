export const LENS_IDS = [
  "for-you",
  "strange",
  "quiet",
  "outside",
  "tonight",
  "culture",
  "active",
  "surprise",
] as const;

export type LensId = (typeof LENS_IDS)[number];

export const DISCOVERY_CATEGORIES = [
  "art",
  "architecture",
  "culture",
  "food",
  "history",
  "nature",
  "viewpoint",
  "walk",
] as const;

export type DiscoveryCategory = (typeof DISCOVERY_CATEGORIES)[number];

export const DISCOVERY_TRAITS = [
  "active",
  "architectural",
  "art-led",
  "atmospheric",
  "experimental",
  "food-led",
  "historic",
  "local",
  "night-friendly",
  "outdoor",
  "quiet",
  "social",
  "unexpected",
] as const;

export type DiscoveryTrait = (typeof DISCOVERY_TRAITS)[number];

export interface GeographicPoint {
  longitude: number;
  latitude: number;
}

export const VERIFICATION_STATUSES = ["verified", "needs_review", "unverified"] as const;

export type VerificationStatus = (typeof VERIFICATION_STATUSES)[number];

export type ProvenanceType =
  "curated-development-seed" | "community-candidate-development-seed";

export interface PlaceholderImageMetadata {
  kind: "art-direction-placeholder";
  alt: string;
  rightsStatus: "purpose-built-placeholder";
  focalPoint: { xPercent: number; yPercent: number };
}

export interface MockRankingEvidence {
  kind: "development-only-mock-ranking";
  baseRelevance: number;
  lensAffinity: Partial<Record<LensId, number>>;
  demoTravelMinutes: number;
}

export interface Discovery {
  /** Undefined is fixture media; null is an authoritative no-approved-photo result. */
  media?: import("./discovery-media").DiscoveryMedia | null;
  id: string;
  slug: string;
  name: string;
  category: DiscoveryCategory;
  neighborhood: string;
  location: GeographicPoint;
  officialAddress: string;
  verificationStatus: VerificationStatus;
  coordinateSource: string;
  sourceUrl: string;
  secondarySourceUrl: string;
  verifiedAt: string | null;
  editorialSentence: string;
  traits: DiscoveryTrait[];
  provenanceType: ProvenanceType;
  provenanceNote: string;
  priceContext: "free" | "low" | "moderate" | "varies" | "verify";
  timeContext: "anytime" | "daylight" | "evening" | "scheduled";
  communityFlag: boolean;
  image: PlaceholderImageMetadata;
  moderationState: "development-only";
  publicationState: "draft";
  mockRankingEvidence: MockRankingEvidence;
}

export class SeedValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SeedValidationError";
  }
}

const idPattern = /^vno-\d{3}$/;
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const validCategories = new Set<string>(DISCOVERY_CATEGORIES);
const validTraits = new Set<string>(DISCOVERY_TRAITS);
const validLenses = new Set<string>(LENS_IDS);
const validVerificationStatuses = new Set<string>(VERIFICATION_STATUSES);

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) {
    throw new SeedValidationError(message);
  }
}

function assertUnitInterval(value: number, path: string) {
  assert(Number.isFinite(value) && value >= 0 && value <= 1, `${path} must be in [0, 1]`);
}

export function validateDiscoverySeeds(input: readonly Discovery[]): Discovery[] {
  assert(
    input.length >= 30 && input.length <= 50,
    "Stage 2 seed count must be between 30 and 50",
  );

  const ids = new Set<string>();
  const slugs = new Set<string>();

  return input.map((record, index) => {
    const path = `seed[${index}]`;
    assert(idPattern.test(record.id), `${path}.id must match vno-000`);
    assert(!ids.has(record.id), `${path}.id must be unique`);
    ids.add(record.id);

    assert(slugPattern.test(record.slug), `${path}.slug is invalid`);
    assert(!slugs.has(record.slug), `${path}.slug must be unique`);
    slugs.add(record.slug);

    assert(record.name.trim().length >= 3, `${path}.name is too short`);
    assert(record.neighborhood.trim().length >= 2, `${path}.neighborhood is required`);
    assert(validCategories.has(record.category), `${path}.category is unsupported`);
    assert(
      record.editorialSentence.trim().length >= 28,
      `${path}.editorialSentence is too short`,
    );
    assert(record.traits.length >= 2, `${path}.traits requires at least two values`);
    assert(
      new Set(record.traits).size === record.traits.length,
      `${path}.traits contains duplicates`,
    );
    record.traits.forEach((trait) =>
      assert(validTraits.has(trait), `${path}.traits contains ${trait}`),
    );

    const { longitude, latitude } = record.location;
    assert(
      Number.isFinite(longitude) && longitude >= 25.05 && longitude <= 25.5,
      `${path}.location.longitude must be inside the Vilnius development bounds`,
    );
    assert(
      Number.isFinite(latitude) && latitude >= 54.55 && latitude <= 54.85,
      `${path}.location.latitude must be inside the Vilnius development bounds`,
    );

    assert(
      record.officialAddress.trim().length >= 3,
      `${path}.officialAddress is required`,
    );
    assert(
      validVerificationStatuses.has(record.verificationStatus),
      `${path}.verificationStatus is unsupported`,
    );
    assert(
      record.coordinateSource.trim().length >= 3,
      `${path}.coordinateSource is required`,
    );
    assert(URL.canParse(record.sourceUrl), `${path}.sourceUrl must be an absolute URL`);
    assert(
      URL.canParse(record.secondarySourceUrl),
      `${path}.secondarySourceUrl must be an absolute URL`,
    );
    assert(
      record.verificationStatus !== "verified" ||
        /^\d{4}-\d{2}-\d{2}$/.test(record.verifiedAt ?? ""),
      `${path}.verifiedAt is required for verified records`,
    );

    assert(
      record.provenanceNote.includes("verify"),
      `${path}.provenanceNote must require verification`,
    );
    assert(record.image.alt.trim().length >= 12, `${path}.image.alt is required`);
    assert(
      record.image.rightsStatus === "purpose-built-placeholder",
      `${path}.image must be a rights-safe placeholder`,
    );
    assert(
      record.moderationState === "development-only",
      `${path} must remain development-only`,
    );
    assert(record.publicationState === "draft", `${path} must remain draft`);
    assert(
      record.mockRankingEvidence.kind === "development-only-mock-ranking",
      `${path}.mockRankingEvidence must be explicitly marked as mock`,
    );
    assertUnitInterval(record.mockRankingEvidence.baseRelevance, `${path}.baseRelevance`);
    assert(
      Number.isInteger(record.mockRankingEvidence.demoTravelMinutes) &&
        record.mockRankingEvidence.demoTravelMinutes > 0,
      `${path}.demoTravelMinutes must be a positive integer`,
    );

    Object.entries(record.mockRankingEvidence.lensAffinity).forEach(([lens, value]) => {
      assert(validLenses.has(lens), `${path}.lensAffinity contains unknown lens ${lens}`);
      assertUnitInterval(value, `${path}.lensAffinity.${lens}`);
    });

    return record;
  });
}

export function isLensId(value: string | undefined): value is LensId {
  return value !== undefined && validLenses.has(value);
}
