import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { verifiedVilniusDiscoveries } from "@/data/seed/vilnius-discoveries";
import { RouteExperience } from "@/features/routes/route-experience";
import type { AuthoredRoute } from "@/features/routes/route-contract";

vi.mock("@/features/world/world-scene", () => ({
  WorldScene: ({
    activeDiscoveryId,
    onSelect,
  }: {
    activeDiscoveryId: string | null;
    onSelect: (id: string) => void;
  }) => (
    <button type="button" onClick={() => onSelect("vno-002")}>
      Map focus {activeDiscoveryId}
    </button>
  ),
}));

const places = new Map(verifiedVilniusDiscoveries.map((place) => [place.id, place]));
const route: AuthoredRoute = {
  curatorLabel: "Vilnius discovery editors",
  expectedDistanceMeters: null,
  expectedDurationMinutes: 210,
  estimateNote: "Editorial time estimate for experiencing all four stops.",
  geometryLengthMeters: null,
  id: "route-1",
  pathCoordinates: null,
  pathKind: "story-connector",
  provenance: "editorial",
  slug: "four-versions-of-vilnius",
  summary: "A former prison, a museum, an art incubator, and a garden ending.",
  title: "Four versions of Vilnius",
  stops: ["vno-004", "vno-002", "vno-010", "vno-011"].flatMap((id, index) => {
    const place = places.get(id);
    return place
      ? [
          {
            dwellMinutes: null,
            id: `point-${id}`,
            label: place.name,
            location: place.location,
            note: null,
            place,
            position: index + 1,
          },
        ]
      : [];
  }),
};

describe("authored route experience", () => {
  it("renders ordered audited stops, estimate, and explicit non-navigation disclosure", async () => {
    const user = userEvent.setup();
    render(<RouteExperience route={route} />);

    expect(screen.getByRole("heading", { name: route.title })).toBeInTheDocument();
    expect(screen.getByText("3 hr 30 min editorial estimate")).toBeInTheDocument();
    expect(screen.getByText(/Curated by Vilnius discovery editors/i)).toBeInTheDocument();
    expect(
      screen.getByText(
        /story connector—not directions, navigation, or an optimized route/i,
      ),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(4);
    expect(screen.getByRole("button", { name: /02 MO Museum/i })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Focus next stop" }));
    expect(screen.getByRole("button", { name: /02 MO Museum/i })).toHaveAttribute(
      "aria-current",
      "step",
    );
  });
});
