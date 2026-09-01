import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { vilniusDiscoveries } from "@/data/seed/vilnius-discoveries";
import { rankMockDiscoveries } from "@/features/recommendations/mock-ranking";
import { MapboxSpatialSurface } from "@/features/world/mapbox-spatial-surface";
import { DEFAULT_WORLD_PRESENTATION } from "@/features/world/mapbox-spatial-model";

describe("Mapbox fallback", () => {
  it("keeps field notes actionable when the public token is missing", async () => {
    const user = userEvent.setup();
    const openList = vi.fn();
    const onLocationState = vi.fn();

    render(
      <MapboxSpatialSurface
        accessToken={undefined}
        discoveries={rankMockDiscoveries(vilniusDiscoveries, "for-you")}
        selectedId={null}
        recenterToken={0}
        presentation={DEFAULT_WORLD_PRESENTATION}
        onSelect={vi.fn()}
        onOpenList={openList}
        onLocationState={onLocationState}
      />,
    );

    await waitFor(() =>
      expect(screen.getByText("The mapped world is unavailable.")).toBeInTheDocument(),
    );
    await user.click(screen.getByRole("button", { name: "Open the index" }));

    expect(openList).toHaveBeenCalledOnce();
    expect(onLocationState).toHaveBeenCalledWith(
      "Map token missing; location has not been requested.",
    );
  });
});
