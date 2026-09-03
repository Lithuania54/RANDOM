import { describe, expect, it } from "vitest";

import { vilniusDiscoveries } from "@/data/seed/vilnius-discoveries";
import type { RankedDiscovery } from "@/features/recommendations/mock-ranking";
import { rankMockDiscoveries } from "@/features/recommendations/mock-ranking";
import { resolveBeaconState } from "@/features/world/beacon";

function ranked(overrides: Partial<RankedDiscovery> = {}): RankedDiscovery {
  return { ...rankMockDiscoveries(vilniusDiscoveries, "for-you", 1)[0], ...overrides };
}

describe("Beacon state resolution", () => {
  it("gives selection precedence over all contextual states", () => {
    const discovery = ranked({ communityFlag: true, timeContext: "evening" });

    expect(resolveBeaconState(discovery, discovery.id, true)).toBe("selected");
  });

  it("shows evening and community provenance states before relevance tiers", () => {
    expect(resolveBeaconState(ranked({ timeContext: "evening" }), null, true)).toBe("now");
    expect(resolveBeaconState(ranked({ communityFlag: true }), null, false)).toBe(
      "community",
    );
  });

  it("maps relevance thresholds to high, medium, and default states", () => {
    expect(resolveBeaconState(ranked({ qualitativeMatch: "strong" }), null, false)).toBe(
      "high",
    );
    expect(
      resolveBeaconState(ranked({ qualitativeMatch: "worth-a-look" }), null, false),
    ).toBe("medium");
    expect(
      resolveBeaconState(ranked({ qualitativeMatch: "different-direction" }), null, false),
    ).toBe("default");
  });

  it("distinguishes event, next, journey, and visited route states", () => {
    const discovery = ranked();
    const journeyStopIds = new Set([discovery.id]);

    expect(
      resolveBeaconState(discovery, discovery.id, false, {
        eventDiscoveryId: discovery.id,
        journeyStopIds,
      }),
    ).toBe("event");
    expect(
      resolveBeaconState(discovery, null, false, {
        journeyStopIds,
        nextJourneyStopId: discovery.id,
      }),
    ).toBe("journey-next");
    expect(
      resolveBeaconState(discovery, null, false, {
        journeyStopIds,
      }),
    ).toBe("journey");
    expect(
      resolveBeaconState(discovery, null, false, {
        journeyStopIds,
        visitedIds: new Set([discovery.id]),
      }),
    ).toBe("visited");
  });
});
