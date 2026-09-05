import {
  act,
  fireEvent,
  render,
  renderHook,
  screen,
  waitFor,
} from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { verifiedVilniusDiscoveries } from "@/data/seed/vilnius-discoveries";
import {
  isSaveIntent,
  visibleSavedIds,
  type SaveResult,
  type SavedSnapshot,
} from "@/features/saved-places/saved-contract";
import { useSavedPlaces } from "@/features/saved-places/use-saved-places";
import { saveSignInHref } from "@/features/saved-places/save-return";
import { validDiscoverySlug } from "@/features/discoveries/canonical-discovery";
import { DiscoveryPage } from "@/features/saved-places/discovery-page";
import { SavedAccount } from "@/features/saved-places/saved-account";
import { DiscoveryVisual } from "@/features/discoveries/discovery-visual";
const readSaved = vi.hoisted(() => vi.fn());
vi.mock("@/features/saved-places/saved-actions", () => ({
  setSavedPlaceAction: vi.fn(),
  readSavedPlacesAction: readSaved,
}));
const snapshot: SavedSnapshot = {
  ids: [],
  status: "ready",
  readMs: 0,
  ownerKey: "owner-a",
};

describe("saved-place domain and UI", () => {
  beforeEach(() => {
    readSaved.mockReset();
    readSaved.mockImplementation(() => new Promise(() => {}));
  });
  it("reconciles fresh flags on focus without letting a stale read overwrite a save", async () => {
    let finishRead!: (value: SavedSnapshot) => void;
    readSaved.mockImplementationOnce(
      () =>
        new Promise<SavedSnapshot>((resolve) => {
          finishRead = resolve;
        }),
    );
    const mutate = vi.fn(async (): Promise<SaveResult> => ({
      status: "success",
      saved: true,
      duplicate: false,
    }));
    const { result } = renderHook(() => useSavedPlaces(snapshot, true, mutate));
    await act(async () => {
      await result.current.toggle("vno-001", "/explore");
    });
    await act(async () => {
      finishRead(snapshot);
    });
    expect(result.current.ids.has("vno-001")).toBe(true);
    readSaved.mockResolvedValueOnce(snapshot);
    act(() => {
      window.dispatchEvent(new Event("focus"));
    });
    await waitFor(() => expect(result.current.ids.has("vno-001")).toBe(false));
    expect(result.current.control("vno-001").message).toBe("");
  });
  it("validates only place, boolean intent and operation ID", () => {
    expect(
      isSaveIntent({
        discoveryId: "vno-001",
        saved: true,
        operationId: crypto.randomUUID(),
        user_id: "ignored",
      }),
    ).toBe(true);
    expect(
      isSaveIntent({ discoveryId: "../private", saved: true, operationId: "bad" }),
    ).toBe(false);
  });
  it("optimistically saves, blocks double-click, rolls back, and retries the same operation", async () => {
    let complete!: (value: SaveResult) => void;
    const mutate = vi.fn(
      () =>
        new Promise<SaveResult>((resolve) => {
          complete = resolve;
        }),
    );
    const { result } = renderHook(() => useSavedPlaces(snapshot, true, mutate));
    act(() => {
      void result.current.toggle("vno-001", "/explore");
      void result.current.toggle("vno-001", "/explore");
    });
    expect(result.current.control("vno-001")).toMatchObject({ saved: true, pending: true });
    expect(mutate).toHaveBeenCalledTimes(1);
    await act(async () => complete({ status: "error", message: "No connection" }));
    expect(result.current.control("vno-001")).toMatchObject({
      saved: false,
      pending: false,
      retry: true,
    });
    act(() => {
      void result.current.toggle("vno-001", "/explore");
    });
    expect(mutate.mock.calls[0]).toEqual(mutate.mock.calls[1]);
    await act(async () => complete({ status: "success", saved: true, duplicate: true }));
    expect(result.current.control("vno-001")).toMatchObject({
      saved: true,
      pending: false,
      retry: false,
    });
  });
  it("clears private flags across accounts and ignores an old owner's in-flight result", async () => {
    let complete!: (value: SaveResult) => void;
    const mutate = () =>
      new Promise<SaveResult>((resolve) => {
        complete = resolve;
      });
    const { result, rerender } = renderHook(
      ({ data }) => useSavedPlaces(data, true, mutate),
      { initialProps: { data: snapshot } },
    );
    act(() => {
      void result.current.toggle("vno-001", "/explore");
    });
    rerender({ data: { ...snapshot, ownerKey: "owner-b" } });
    await act(async () => complete({ status: "success", saved: true, duplicate: false }));
    expect(result.current.ids.size).toBe(0);
  });
  it("preserves a safe non-mutating post-auth return", () => {
    const result = new URL(
      saveSignInHref("/explore?lens=quiet&selected=open-gallery"),
      "https://internal.invalid",
    );
    expect(result.searchParams.get("returnTo")).toBe(
      "/explore?lens=quiet&selected=open-gallery&save=ready",
    );
    expect(saveSignInHref("https://evil.invalid")).not.toContain("evil");
  });
  it("keeps saved-list order and omits unpublished, rejected and closed records", () => {
    const row = (stable_key: string) => ({
      places: {
        stable_key,
        publication_state: "published",
        moderation_state: "approved",
        verification_status: "verified",
        operating_status: "active",
      },
    });
    const hidden = row("hidden");
    hidden.places.publication_state = "archived";
    const closed = row("closed");
    closed.places.operating_status = "permanently_closed";
    expect(visibleSavedIds([row("newest"), hidden, closed, row("oldest")])).toEqual([
      "newest",
      "oldest",
    ]);
  });
  it("accepts canonical slugs, not arbitrary path segments", () => {
    expect(validDiscoverySlug("open-gallery")).toBe(true);
    expect(validDiscoverySlug("../account")).toBe(false);
  });
  it("renders direct factual details without invented personalized reasons or Mapbox", () => {
    render(
      <DiscoveryPage
        discovery={verifiedVilniusDiscoveries[0]}
        snapshot={snapshot}
        authenticated
      />,
    );
    expect(screen.getByRole("heading", { name: "Open Gallery" })).toBeInTheDocument();
    expect(screen.queryByText("Why it fits")).not.toBeInTheDocument();
    expect(document.querySelector(".mapboxgl-map")).toBeNull();
    expect(screen.getByText(/No place photograph/)).toBeInTheDocument();
  });
  it("replaces a failed exact image with an honest field note", () => {
    render(<DiscoveryVisual discovery={verifiedVilniusDiscoveries[1]} />);
    fireEvent.error(screen.getByRole("img"));
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(screen.getByText(/No place photograph available/)).toBeInTheDocument();
  });
  it("renders an intentional saved empty state, not an empty-data error", () => {
    render(<SavedAccount discoveries={[]} snapshot={snapshot} />);
    expect(screen.getByText("Keep a place for later.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Find your next place/ })).toHaveAttribute(
      "href",
      "/explore",
    );
  });
});
