export const COLLECTION_VISIBILITIES = ["private", "public"] as const;
export const COLLECTION_COVER_TREATMENTS = ["paper", "atlas", "night", "warm"] as const;

export type CollectionVisibility = (typeof COLLECTION_VISIBILITIES)[number];
export type CollectionCoverTreatment = (typeof COLLECTION_COVER_TREATMENTS)[number];
export type CollectionStatus = "active" | "archived" | "removed";
export type CollectionProvenanceKind = "editorial" | "member";

export interface CollectionItem {
  placeId: string;
  stableKey: string;
  slug: string;
  name: string;
  editorialSentence: string;
  note: string | null;
  position: number;
}

export interface CollectionSummary {
  id: string;
  slug: string;
  title: string;
  description: string;
  coverTreatment: CollectionCoverTreatment;
  visibility: CollectionVisibility;
  status: CollectionStatus;
  provenanceKind: CollectionProvenanceKind;
  curatorLabel: string;
  revision: number;
  itemCount: number;
}

export interface CollectionView extends CollectionSummary {
  items: CollectionItem[];
  isOwner: boolean;
}

export interface SelectableCanonicalPlace {
  id: string;
  stableKey: string;
  slug: string;
  name: string;
  neighborhood: string;
  category: string;
}

export type CollectionCommand =
  | {
      command: "create";
      payload: {
        title: string;
        description: string;
        coverTreatment: CollectionCoverTreatment;
        visibility: CollectionVisibility;
      };
    }
  | {
      command: "update_metadata";
      payload: {
        collectionId: string;
        expectedRevision: number;
        title: string;
        description: string;
        coverTreatment: CollectionCoverTreatment;
        visibility: CollectionVisibility;
      };
    }
  | {
      command: "add_item";
      payload: {
        collectionId: string;
        expectedRevision: number;
        placeId: string;
        note: string;
      };
    }
  | {
      command: "remove_item";
      payload: { collectionId: string; expectedRevision: number; placeId: string };
    }
  | {
      command: "reorder";
      payload: { collectionId: string; expectedRevision: number; placeIds: string[] };
    }
  | {
      command: "archive";
      payload: { collectionId: string; expectedRevision: number };
    };

export type CollectionRequest = CollectionCommand & { operationId: string };
export type CollectionActionResult =
  | {
      status: "success";
      id: string;
      slug: string;
      revision: number;
      duplicate: boolean;
    }
  | {
      status: "error";
      code: "invalid" | "unauthorized" | "stale" | "unavailable";
      message: string;
    };
