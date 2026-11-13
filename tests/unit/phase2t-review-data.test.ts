import { describe, expect, it } from "vitest";

import { VILNIUS_PROPOSAL_BOUNDS } from "@/features/community/community-contract";
import {
  phase2TReviewPlaces,
  phase2TReviewStats,
} from "@/features/design-redesign-v2/phase2t-review-data";

describe("Phase 2T review corpus", () => {
  it("meets the expanded place evidence contract", () => {
    expect(phase2TReviewStats).toEqual({
      total: 192,
      exactPhotos: 192,
      sourceLinked: 192,
      activityLabeled: 192,
      uniqueIdentities: 192,
      uniqueImages: 192,
    });
  });

  it("keeps every browseable record exact, sourced, licensed, and in bounds", () => {
    for (const place of phase2TReviewPlaces) {
      expect(place.media?.exactPlace, place.name).toBe(true);
      expect(place.media?.src, place.name).toMatch(/^\/images\//);
      expect(place.media?.sourceUrl, place.name).toMatch(
        /^https:\/\/commons\.wikimedia\.org\//,
      );
      expect(place.media?.license, place.name).not.toBe("");
      expect(place.contentEvidence.identitySourceUrl, place.name).toMatch(/^https:\/\//);
      expect(place.contentEvidence.coordinateSourceUrl, place.name).toMatch(/^https:\/\//);
      expect(
        place.activityLabel.trim().split(/\s+/).length,
        place.name,
      ).toBeLessThanOrEqual(4);
      expect(place.location.longitude, place.name).toBeGreaterThanOrEqual(
        VILNIUS_PROPOSAL_BOUNDS.west,
      );
      expect(place.location.longitude, place.name).toBeLessThanOrEqual(
        VILNIUS_PROPOSAL_BOUNDS.east,
      );
      expect(place.location.latitude, place.name).toBeGreaterThanOrEqual(
        VILNIUS_PROPOSAL_BOUNDS.south,
      );
      expect(place.location.latitude, place.name).toBeLessThanOrEqual(
        VILNIUS_PROPOSAL_BOUNDS.north,
      );
    }
  });

  it("includes the required long-name stress cases", () => {
    const names = new Set(phase2TReviewPlaces.map((place) => place.name));
    for (const name of [
      "Energy and Technology Museum",
      "Lukiškės Prison 2.0",
      "Bastion of the Vilnius Defence Wall",
      "Vilnius University Botanical Garden, Kairėnai",
      "Užupis Art Incubator",
      "Pūčkoriai Exposure",
    ]) {
      expect(names.has(name), name).toBe(true);
    }
  });
});
