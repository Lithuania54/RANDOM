import { describe, expect, it } from "vitest";

import {
  reviewRequiredVilniusDiscoveries,
  verifiedVilniusDiscoveries,
  vilniusDiscoveries,
} from "@/data/seed/vilnius-discoveries";
import {
  SeedValidationError,
  validateDiscoverySeeds,
} from "@/features/discoveries/discovery";

describe("Vilnius discovery seed validation", () => {
  it("keeps the Stage 2 fixture set inside the documented size and safety constraints", () => {
    expect(vilniusDiscoveries).toHaveLength(36);
    expect(validateDiscoverySeeds(vilniusDiscoveries)).toHaveLength(36);
    expect(vilniusDiscoveries.every((seed) => seed.publicationState === "draft")).toBe(
      true,
    );
    expect(
      vilniusDiscoveries.every(
        (seed) => seed.mockRankingEvidence.kind === "development-only-mock-ranking",
      ),
    ).toBe(true);
  });

  it("gates the real-map set to records with complete verification evidence", () => {
    expect(verifiedVilniusDiscoveries).toHaveLength(26);
    expect(reviewRequiredVilniusDiscoveries).toHaveLength(10);
    expect(
      verifiedVilniusDiscoveries.every(
        (seed) => seed.verificationStatus === "verified" && seed.verifiedAt,
      ),
    ).toBe(true);
  });

  it("rejects coordinates outside the Vilnius development bounds", () => {
    const invalidSeeds = vilniusDiscoveries.map((seed, index) =>
      index === 0 ? { ...seed, location: { ...seed.location, longitude: 24.99 } } : seed,
    );

    expect(() => validateDiscoverySeeds(invalidSeeds)).toThrow(SeedValidationError);
    expect(() => validateDiscoverySeeds(invalidSeeds)).toThrow(
      /Vilnius development bounds/,
    );
  });

  it("rejects duplicate stable identifiers", () => {
    const invalidSeeds = vilniusDiscoveries.map((seed, index) =>
      index === 1 ? { ...seed, id: vilniusDiscoveries[0].id } : seed,
    );

    expect(() => validateDiscoverySeeds(invalidSeeds)).toThrow(/id must be unique/);
  });
});
