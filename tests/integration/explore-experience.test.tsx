import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { verifiedVilniusDiscoveries } from "@/data/seed/vilnius-discoveries";
import { LENS_IDS } from "@/features/discoveries/discovery";
import { ExploreExperience } from "@/features/explore/explore-experience";
import {
  getAuthoredJourneyStops,
  getProductionMapCandidates,
} from "@/features/journeys/authored-vilnius-journey";

vi.mock("@/features/saved-places/saved-actions", () => ({
  setSavedPlaceAction: vi.fn(async (input: { saved: boolean }) => ({
    status: "success",
    saved: input.saved,
    duplicate: false,
  })),
  readSavedPlacesAction: vi.fn(() => new Promise(() => {})),
}));

vi.mock("@/features/world/world-scene", () => ({
  WorldScene: ({
    discoveries,
    selectedId,
    activeDiscoveryId,
    onSelect,
  }: {
    discoveries: { id: string; name: string }[];
    selectedId: string | null;
    activeDiscoveryId?: string | null;
    onSelect: (id: string) => void;
  }) => (
    <section
      className="world-scene"
      data-selected-id={selectedId ?? "none"}
      data-active-id={activeDiscoveryId ?? "none"}
    >
      {discoveries.map((discovery) => (
        <button
          key={discovery.id}
          type="button"
          aria-label={`Map beacon ${discovery.name}`}
          onClick={() => onSelect(discovery.id)}
        >
          {discovery.name}
        </button>
      ))}
    </section>
  ),
}));

function renderExplore(
  overrides: Partial<React.ComponentProps<typeof ExploreExperience>> = {},
) {
  const rankedByLens = Object.fromEntries(
    LENS_IDS.map((lensId) => [
      lensId,
      getProductionMapCandidates(verifiedVilniusDiscoveries, lensId, "browse", null),
    ]),
  ) as React.ComponentProps<typeof ExploreExperience>["rankedByLens"];
  return render(
    <ExploreExperience
      journeyStops={getAuthoredJourneyStops(verifiedVilniusDiscoveries, "for-you")}
      rankedByLens={rankedByLens}
      rankVersion="development-mock-v1"
      rankingSource="fixture-fallback"
      personalizationStatus="anonymous"
      initialLens="for-you"
      initialSelectedId={null}
      initialView="world"
      {...overrides}
    />,
  );
}

describe("Explore experience", () => {
  beforeEach(() => {
    window.history.replaceState({}, "", "/explore");
  });

  it("changes compact lens copy, candidate context, and the shareable URL", async () => {
    const user = userEvent.setup();
    const { container } = renderExplore();

    await user.click(screen.getByRole("button", { name: "Quiet" }));

    expect(container.querySelector("main")).toHaveAttribute("data-lens", "quiet");
    expect(window.location.search).toBe("?lens=quiet");
  });

  it("keeps world selection, exact-place detail, account save, and URL state synchronized", async () => {
    const user = userEvent.setup();
    const firstCandidate = getProductionMapCandidates(
      verifiedVilniusDiscoveries,
      "for-you",
      "browse",
      null,
    )[0];
    renderExplore({
      accountDisplayName: "Test Explorer",
      initialSaved: { ids: [], status: "ready", readMs: 0, ownerKey: "test-owner" },
    });

    await user.click(
      screen.getByRole("button", { name: `Map beacon ${firstCandidate.name}` }),
    );

    expect(screen.getByRole("heading", { name: firstCandidate.name })).toBeInTheDocument();
    expect(screen.getByText(firstCandidate.officialAddress)).toBeInTheDocument();
    expect(window.location.search).toBe(`?selected=${firstCandidate.slug}`);

    await user.click(screen.getByRole("button", { name: "Save place" }));
    expect(screen.getByText("Saved to your places.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Remove from saved" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await user.click(screen.getByRole("button", { name: "Close selected discovery" }));
    await user.click(screen.getByRole("button", { name: "List view" }));
    expect(
      within(screen.getByRole("list")).getByText(`${firstCandidate.name} · Saved`),
    ).toBeInTheDocument();
  });

  it("keeps route creation out of Browse and lets an existing journey exit", async () => {
    const user = userEvent.setup();
    const browse = renderExplore();

    expect(
      screen.queryByRole("button", { name: /Make me a journey/ }),
    ).not.toBeInTheDocument();
    browse.unmount();

    const { container } = renderExplore({ initialMode: "journey" });
    const mapHost = container.querySelector(".world-scene");

    expect(container.querySelector("main")).toHaveAttribute("data-mode", "journey");
    expect(container.querySelector(".world-scene")).toBe(mapHost);
    expect(screen.getByRole("heading", { name: /Four stops/ })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Exit journey" }));

    expect(container.querySelector("main")).toHaveAttribute("data-mode", "browse");
    expect(container.querySelector(".world-scene")).toBe(mapHost);
    expect(window.location.pathname).toBe("/explore");
    expect(window.location.search).toBe("");
  });

  it("selects a journey stop semantically and exposes onward context", async () => {
    const user = userEvent.setup();
    renderExplore({ initialMode: "journey" });

    await user.click(screen.getByRole("button", { name: /MO Museum.*Old Town edge/ }));

    expect(screen.getByRole("heading", { name: "MO Museum" })).toBeInTheDocument();
    expect(screen.getByText("Stop 2 of 4")).toBeInTheDocument();
    expect(screen.getByText("Onward to Užupis Art Incubator")).toBeInTheDocument();
    expect(window.location.search).toBe("?selected=mo-museum&mode=journey");
  });

  it("offers the same production candidates in the semantic list", async () => {
    const user = userEvent.setup();
    const { container } = renderExplore();

    await user.click(screen.getByRole("button", { name: "List view" }));
    const list = screen.getByRole("list");
    expect(within(list).getAllByRole("listitem")).toHaveLength(8);
    expect(container.querySelector("main")).toHaveAttribute("data-view", "list");

    const firstButton = within(list).getAllByRole("button")[0];
    await user.click(firstButton);

    await waitFor(() => {
      expect(container.querySelector("main")).toHaveAttribute("data-view", "world");
    });
  });

  it("keeps review controls and fictional review events out of production Explore", () => {
    renderExplore();

    expect(screen.queryByText("MAP METRICS")).not.toBeInTheDocument();
    expect(screen.queryByText(/NOT A REAL EVENT/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/treatment comparison/i)).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /debug/i })).not.toBeInTheDocument();
  });

  it("keeps the recommendation rail and Map Beacon on one active discovery", async () => {
    const user = userEvent.setup();
    const { container } = renderExplore();
    const candidates = getProductionMapCandidates(
      verifiedVilniusDiscoveries,
      "for-you",
      "browse",
      null,
    );
    const secondCandidate = candidates[1];

    await user.click(
      screen.getByRole("button", { name: `Map beacon ${secondCandidate.name}` }),
    );

    expect(container.querySelector("main")).toHaveAttribute(
      "data-active-discovery",
      secondCandidate.id,
    );
    await user.click(screen.getByRole("button", { name: "Close selected discovery" }));
    expect(
      container.querySelector(
        `.mobile-discovery-rail__card[data-discovery-id="${secondCandidate.id}"]`,
      ),
    ).toHaveAttribute("data-active", "true");
    expect(
      within(
        container.querySelector(
          `.mobile-discovery-rail__card[data-discovery-id="${secondCandidate.id}"]`,
        ) as HTMLElement,
      ).getByRole("button", { name: new RegExp(secondCandidate.name) }),
    ).toBeInTheDocument();
  });

  it("changes the rail preview without opening detail, then opens the same recommendation", async () => {
    const user = userEvent.setup();
    const { container } = renderExplore();
    const candidates = getProductionMapCandidates(
      verifiedVilniusDiscoveries,
      "for-you",
      "browse",
      null,
    );

    await user.click(screen.getByRole("button", { name: "Next ranked discovery" }));

    expect(container.querySelector("main")).toHaveAttribute(
      "data-active-discovery",
      candidates[1].id,
    );
    expect(container.querySelector("main")).toHaveAttribute("data-selected", "false");

    const activeCard = container.querySelector(
      `.mobile-discovery-rail__card[data-discovery-id="${candidates[1].id}"] button`,
    );
    await user.click(activeCard as HTMLButtonElement);

    expect(screen.getByRole("heading", { name: candidates[1].name })).toBeInTheDocument();
    expect(window.location.search).toBe(`?selected=${candidates[1].slug}`);
  });

  it("moves selected discoveries and exposes keyboard sheet states", async () => {
    const user = userEvent.setup();
    const { container } = renderExplore();
    const firstCandidate = getProductionMapCandidates(
      verifiedVilniusDiscoveries,
      "for-you",
      "browse",
      null,
    )[0];

    await user.click(
      screen.getByRole("button", { name: `Map beacon ${firstCandidate.name}` }),
    );
    await user.click(screen.getByRole("button", { name: "Next ranked discovery" }));

    expect(container.querySelector("main")).toHaveAttribute("data-selected", "true");
    expect(container.querySelector("main")).toHaveAttribute("data-sheet-state", "partial");

    await user.click(
      screen.getByRole("button", { name: "Expand selected discovery to full details" }),
    );
    expect(container.querySelector("main")).toHaveAttribute("data-sheet-state", "full");

    await user.click(
      screen.getByRole("button", {
        name: "Collapse selected discovery to partial details",
      }),
    );
    expect(container.querySelector("main")).toHaveAttribute("data-sheet-state", "partial");
  });

  it("focuses selected content, removes hidden controls, and restores the trigger", async () => {
    const user = userEvent.setup();
    const firstCandidate = getProductionMapCandidates(
      verifiedVilniusDiscoveries,
      "for-you",
      "browse",
      null,
    )[0];
    renderExplore();
    const trigger = screen.getByRole("button", {
      name: `Map beacon ${firstCandidate.name}`,
    });

    await user.click(trigger);

    expect(screen.getByRole("heading", { name: firstCandidate.name })).toHaveFocus();
    expect(screen.queryByRole("navigation", { name: "Product navigation" })).toBeNull();
    expect(screen.queryByRole("region", { name: "Discovery lens" })).toBeNull();
    expect(screen.queryByRole("region", { name: "Map location" })).toBeNull();

    await user.click(screen.getByRole("button", { name: "Close selected discovery" }));
    await waitFor(() => expect(trigger).toHaveFocus());
  });

  it("marks a Journey stop found locally, advances, and restores Browse on browser back", async () => {
    const user = userEvent.setup();
    const { container } = renderExplore({ initialMode: "journey" });
    const journeyPanel = screen.getByRole("region", {
      name: "Four stops. One authored city thread.",
    });

    await user.click(
      within(journeyPanel).getByRole("button", { name: /Lukiškės Prison 2\.0/ }),
    );
    await user.click(screen.getByRole("button", { name: "Mark found" }));
    expect(screen.getByRole("button", { name: "Found" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    await user.click(screen.getByRole("button", { name: "Continue to next stop" }));
    expect(screen.getByRole("heading", { name: "MO Museum" })).toBeInTheDocument();

    act(() => {
      window.history.replaceState({}, "", "/explore");
      window.dispatchEvent(new PopStateEvent("popstate", { state: {} }));
    });

    await waitFor(() => {
      expect(container.querySelector("main")).toHaveAttribute("data-mode", "browse");
      expect(container.querySelector("main")).toHaveAttribute("data-selected", "false");
    });
  });
});
