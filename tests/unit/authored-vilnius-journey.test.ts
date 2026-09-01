import { describe, expect, it } from "vitest";

import {
  reviewRequiredVilniusDiscoveries,
  verifiedVilniusDiscoveries,
} from "@/data/seed/vilnius-discoveries";
import {
  AUTHORED_VILNIUS_JOURNEY_STOP_IDS,
  getAuthoredJourneyStops,
  getProductionMapCandidates,
} from "@/features/journeys/authored-vilnius-journey";

describe("authored Vilnius journey", () => {
  it("preserves the approved verified four-stop order", () => {
    const stops = getAuthoredJourneyStops(verifiedVilniusDiscoveries, "for-you");

    expect(stops.map((stop) => stop.id)).toEqual(AUTHORED_VILNIUS_JOURNEY_STOP_IDS);
    expect(stops.map((stop) => stop.name)).toEqual([
      "Lukiškės Prison 2.0",
      "MO Museum",
      "Užupis Art Incubator",
      "Bernardine Garden",
    ]);
    expect(stops.every((stop) => stop.verificationStatus === "verified")).toBe(true);
  });

  it("locks the audited MO Museum address and coordinates", () => {
    const mo = getAuthoredJourneyStops(verifiedVilniusDiscoveries, "for-you").find(
      (stop) => stop.id === "vno-002",
    );

    expect(mo?.officialAddress).toBe("Pylimo g. 17, Vilnius");
    expect(mo?.location).toEqual({ longitude: 25.2774967, latitude: 54.6793497 });
  });

  it("returns five to eight verified, exact-media production candidates", () => {
    const browse = getProductionMapCandidates(
      [...verifiedVilniusDiscoveries, ...reviewRequiredVilniusDiscoveries],
      "for-you",
      "browse",
      null,
    );
    const journey = getProductionMapCandidates(
      [...verifiedVilniusDiscoveries, ...reviewRequiredVilniusDiscoveries],
      "quiet",
      "journey",
      null,
    );

    expect(browse.length).toBeGreaterThanOrEqual(5);
    expect(browse.length).toBeLessThanOrEqual(8);
    expect(journey.length).toBeGreaterThanOrEqual(5);
    expect(journey.length).toBeLessThanOrEqual(8);
    expect(
      [...browse, ...journey].every((item) => item.verificationStatus === "verified"),
    ).toBe(true);
    expect(journey.slice(0, 4).map((stop) => stop.id)).toEqual(
      AUTHORED_VILNIUS_JOURNEY_STOP_IDS,
    );
    expect(
      [...browse, ...journey].some((item) =>
        reviewRequiredVilniusDiscoveries.some((blocked) => blocked.id === item.id),
      ),
    ).toBe(false);
  });
});
