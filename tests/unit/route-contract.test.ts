import { describe, expect, it } from "vitest";

import {
  isRouteCoordinate,
  routeEstimateLabel,
  routePathDescription,
  routeStopsToWorldDiscoveries,
} from "@/features/routes/route-contract";
import { verifiedVilniusDiscoveries } from "@/data/seed/vilnius-discoveries";

describe("authored route contract", () => {
  it("validates geographic coordinates without accepting partial or out-of-range geometry", () => {
    expect(isRouteCoordinate([25.28, 54.69])).toBe(true);
    expect(isRouteCoordinate([25.28])).toBe(false);
    expect(isRouteCoordinate([195, 54.69])).toBe(false);
    expect(isRouteCoordinate([25.28, "54.69"])).toBe(false);
  });

  it("keeps editorial estimates and story connectors distinct from navigation claims", () => {
    expect(routeEstimateLabel(210)).toBe("3 hr 30 min editorial estimate");
    expect(routePathDescription(null)).toMatch(
      /not directions, navigation, or an optimized route/i,
    );
    expect(routePathDescription([[25.28, 54.69]])).toMatch(/not directions/i);
  });

  it("uses the route read coordinate as authority for a linked canonical stop", () => {
    const place = verifiedVilniusDiscoveries[0];
    const [worldStop] = routeStopsToWorldDiscoveries([
      {
        id: "point-1",
        position: 1,
        place,
        location: { longitude: 25.31, latitude: 54.7 },
        label: place.name,
        note: null,
        dwellMinutes: null,
      },
    ]);
    expect(worldStop.location).toEqual({ longitude: 25.31, latitude: 54.7 });
  });
});
