import { describe, expect, it } from "vitest";
import { verifiedVilniusDiscoveries } from "@/data/seed/vilnius-discoveries";
import {
  getDiscoveryPresentation,
  hasApprovedDiscoveryPresentation,
} from "@/features/discoveries/discovery-media";

describe("Stage 9 approved presentation policy", () => {
  it("admits the 26 audited places while preserving eight exact photographs", () => {
    expect(
      verifiedVilniusDiscoveries.filter(hasApprovedDiscoveryPresentation),
    ).toHaveLength(26);
    expect(
      verifiedVilniusDiscoveries.filter(
        (d) => getDiscoveryPresentation(d).kind === "exact-photo",
      ),
    ).toHaveLength(8);
    expect(
      verifiedVilniusDiscoveries.filter(
        (d) => getDiscoveryPresentation(d).kind === "intentional-no-photo",
      ),
    ).toHaveLength(18);
  });
  it("does not implicitly approve new places or use the historical neutral image", () => {
    const unknown = {
      ...verifiedVilniusDiscoveries[0],
      id: "future-place",
      slug: "future-place",
    };
    expect(hasApprovedDiscoveryPresentation(unknown)).toBe(false);
    expect(getDiscoveryPresentation(unknown)).toEqual({
      kind: "intentional-no-photo",
      approved: false,
    });
  });
  it("honors canonical photo removal instead of resurrecting fixture photography", () => {
    const exact = verifiedVilniusDiscoveries.find(
      (d) => getDiscoveryPresentation(d).kind === "exact-photo",
    )!;
    expect(getDiscoveryPresentation({ ...exact, media: null })).toEqual({
      kind: "intentional-no-photo",
      approved: true,
    });
  });
});
