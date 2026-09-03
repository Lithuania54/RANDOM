import { describe, expect, it } from "vitest";

import { vilniusDiscoveries } from "@/data/seed/vilnius-discoveries";
import {
  formatDemoRelevance,
  rankMockDiscoveries,
} from "@/features/recommendations/mock-ranking";

describe("development-only mock ranking", () => {
  it("is deterministic, limited, and provides concise fit reasons", () => {
    const firstPass = rankMockDiscoveries(vilniusDiscoveries, "for-you");
    const secondPass = rankMockDiscoveries(vilniusDiscoveries, "for-you");

    expect(firstPass).toHaveLength(9);
    expect(secondPass.map((item) => item.id)).toEqual(firstPass.map((item) => item.id));
    expect(firstPass.map((item) => item.rank)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(firstPass.every((item) => item.reasons.length === 3)).toBe(true);
    expect(firstPass.every((item) => item.rankVersion === "development-mock-v1")).toBe(
      true,
    );
  });

  it("changes the ordered field when the active lens changes", () => {
    const quiet = rankMockDiscoveries(vilniusDiscoveries, "quiet");
    const tonight = rankMockDiscoveries(vilniusDiscoveries, "tonight");

    expect(quiet.map((item) => item.id)).not.toEqual(tonight.map((item) => item.id));
    expect(
      quiet[0].traits.some((trait) => ["quiet", "outdoor", "historic"].includes(trait)),
    ).toBe(true);
    expect(
      tonight[0].traits.some((trait) =>
        ["night-friendly", "social", "experimental"].includes(trait),
      ),
    ).toBe(true);
  });

  it("maps numeric demo values to human-readable bands", () => {
    expect(formatDemoRelevance(0.9)).toBe("strong");
    expect(formatDemoRelevance(0.75)).toBe("worth-a-look");
    expect(formatDemoRelevance(0.5)).toBe("different-direction");
  });
});
