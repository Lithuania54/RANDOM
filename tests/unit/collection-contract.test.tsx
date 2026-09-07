import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { CollectionView } from "@/features/collections/collection-contract";
import { PublicCollection } from "@/features/collections/collection-ui";
import {
  isCollectionSlug,
  validateCollectionRequest,
} from "@/features/collections/collection-validation";

vi.mock("@/features/collections/collection-actions", () => ({
  runCollectionAction: vi.fn(),
}));

const collectionId = "a0000000-0000-4000-8000-000000000001";
const placeId = "b0000000-0000-4000-8000-000000000001";
const operationId = "c0000000-0000-4000-8000-000000000001";

const collection: CollectionView = {
  id: collectionId,
  slug: "small-vilnius-rooms",
  title: "Small Vilnius rooms",
  description: "A considered sequence of places with a quiet interior scale.",
  coverTreatment: "atlas",
  visibility: "public",
  status: "active",
  provenanceKind: "editorial",
  curatorLabel: "Near / Elsewhere editorial desk",
  revision: 3,
  itemCount: 1,
  isOwner: false,
  items: [
    {
      placeId,
      stableKey: "vno-001",
      slug: "open-gallery",
      name: "Open Gallery",
      editorialSentence: "A small gallery with a focused program and time to look.",
      note: "Begin here before the afternoon fades.",
      position: 0,
    },
  ],
};

describe("collection contract", () => {
  it("accepts bounded metadata and only caller-safe collection commands", () => {
    const result = validateCollectionRequest({
      operationId,
      command: "update_metadata",
      payload: {
        collectionId,
        expectedRevision: 3,
        title: "A revised collection",
        description: "",
        coverTreatment: "paper",
        visibility: "private",
      },
    });
    expect(result).toMatchObject({ valid: true });
    expect(
      validateCollectionRequest({
        operationId,
        command: "update_metadata",
        payload: {
          collectionId,
          expectedRevision: 3,
          title: "A revised collection",
          description: "",
          coverTreatment: "paper",
          visibility: "private",
          owner_id: "forged-owner",
        },
      }),
    ).toMatchObject({ valid: false });
  });

  it("requires exact, unique place IDs when reordering", () => {
    expect(
      validateCollectionRequest({
        operationId,
        command: "reorder",
        payload: { collectionId, expectedRevision: 3, placeIds: [placeId, placeId] },
      }),
    ).toMatchObject({ valid: false });
    expect(
      validateCollectionRequest({
        operationId,
        command: "reorder",
        payload: { collectionId, expectedRevision: 3, placeIds: [placeId] },
      }),
    ).toMatchObject({ valid: true });
  });

  it("accepts durable collection slugs, never traversal-like segments", () => {
    expect(isCollectionSlug("small-vilnius-rooms")).toBe(true);
    expect(isCollectionSlug("../account")).toBe(false);
    expect(isCollectionSlug("Small Rooms")).toBe(false);
  });

  it("renders explicit editorial provenance, ordered canonical places, and no social claims", () => {
    render(<PublicCollection collection={collection} />);
    expect(screen.getByRole("heading", { name: collection.title })).toBeInTheDocument();
    expect(screen.getByText(/editorial collection/i)).toBeInTheDocument();
    expect(screen.getByText(/Near \/ Elsewhere editorial desk/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Open Gallery" })).toHaveAttribute(
      "href",
      "/discoveries/open-gallery",
    );
    expect(screen.queryByText(/followers|likes|comments/i)).not.toBeInTheDocument();
  });

  it("labels an owner-only page as private", () => {
    render(
      <PublicCollection
        collection={{ ...collection, visibility: "private", isOwner: true }}
      />,
    );
    expect(
      screen.getByText(/private collection · only you can see this/i),
    ).toBeInTheDocument();
  });
});
