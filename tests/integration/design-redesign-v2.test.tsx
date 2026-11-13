import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { verifiedVilniusDiscoveries } from "@/data/seed/vilnius-discoveries";
import {
  phase2TReviewPlaces,
  phase2TReviewStats,
} from "@/features/design-redesign-v2/phase2t-review-data";
import {
  getEditorialEdition,
  getFourVersions,
} from "@/features/design-redesign-v2/prototype-data";
import { V2Contribute } from "@/features/design-redesign-v2/v2-contribute";
import { V2Home } from "@/features/design-redesign-v2/v2-home";
import { V2PlaceDetail } from "@/features/design-redesign-v2/v2-place-detail";
import { V2Shell } from "@/features/design-redesign-v2/v2-shell";

vi.mock("next/navigation", () => ({
  usePathname: () => "/design-review/v2",
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("@/features/design-redesign-v2/v2-location-picker", () => ({
  V2LocationPicker: ({ onChange }: { onChange: (value: unknown) => void }) => (
    <button
      type="button"
      onClick={() =>
        onChange({ longitude: 25.2797, latitude: 54.6872, buildingSelected: true })
      }
    >
      Use this building
    </button>
  ),
}));

describe("Phase 2T design-review prototype", () => {
  it("keeps the audited authored production collection order", () => {
    expect(getFourVersions(verifiedVilniusDiscoveries).map((place) => place.slug)).toEqual([
      "lukiskes-prison-2",
      "mo-museum",
      "uzupis-art-incubator",
      "bernardine-garden",
    ]);
  });

  it("uses seven exact-photo records in the editorial edition", () => {
    const edition = getEditorialEdition(phase2TReviewPlaces);
    expect(edition).toHaveLength(7);
    expect(edition.every((place) => place.media?.exactPlace)).toBe(true);
  });

  it("exposes the expanded place evidence-backed Phase 2T browsing context", () => {
    expect(phase2TReviewStats).toMatchObject({
      total: 192,
      exactPhotos: 192,
      sourceLinked: 192,
      activityLabeled: 192,
      uniqueIdentities: 192,
      uniqueImages: 192,
    });
  });

  it("shows exact media and provenance on a place detail", () => {
    const place = phase2TReviewPlaces[0];
    render(<V2PlaceDetail discovery={place} next={phase2TReviewPlaces[1]} />);
    expect(screen.getByRole("heading", { name: place.name })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: place.media!.alt })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Wikimedia Commons/i })).toHaveAttribute(
      "href",
      place.media!.sourceUrl,
    );
  });

  it("makes the primary homepage action open Explore", () => {
    const featured = phase2TReviewPlaces.slice(0, 5);
    render(<V2Home discoveries={featured} />);
    expect(screen.getByRole("link", { name: /Follow the city/i })).toHaveAttribute(
      "href",
      "/design-review/v2/explore",
    );
  });

  it("closes the global menu with one Escape and restores trigger focus", async () => {
    Object.defineProperties(HTMLDialogElement.prototype, {
      close: {
        configurable: true,
        value(this: HTMLDialogElement) {
          this.removeAttribute("open");
        },
      },
      showModal: {
        configurable: true,
        value(this: HTMLDialogElement) {
          this.setAttribute("open", "");
        },
      },
    });
    vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
      callback(0);
      return 1;
    });

    render(
      <V2Shell>
        <span>Review page</span>
      </V2Shell>,
    );
    const trigger = screen.getByRole("button", { name: "Menu" });
    fireEvent.click(trigger);
    const dialog = screen.getByRole("dialog");
    fireEvent.keyDown(dialog, { key: "Escape" });

    await waitFor(() => {
      expect(dialog).not.toHaveAttribute("open");
      expect(trigger).toHaveFocus();
    });
    vi.unstubAllGlobals();
  });

  it("requires a map-confirmed location and an image before contribution review", () => {
    Object.defineProperties(URL, {
      createObjectURL: {
        configurable: true,
        value: vi.fn(() => "blob:preview"),
      },
      revokeObjectURL: {
        configurable: true,
        value: vi.fn(),
      },
    });
    render(<V2Contribute />);
    expect(screen.getByRole("heading", { name: "Where is it?" })).toBeInTheDocument();
    const submit = screen.getByRole("button", { name: "Send for owner review" });
    expect(submit).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Use this building" }));
    expect(submit).toBeDisabled();
    fireEvent.change(screen.getByLabelText(/Add 1–6 images/), {
      target: { files: [new File(["photo"], "place.jpg", { type: "image/jpeg" })] },
    });
    expect(submit).toBeEnabled();
  });
});
