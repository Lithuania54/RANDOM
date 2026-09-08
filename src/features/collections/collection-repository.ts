import "server-only";
import { cache } from "react";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import type {
  CollectionActionResult,
  CollectionCoverTreatment,
  CollectionItem,
  CollectionProvenanceKind,
  CollectionRequest,
  CollectionStatus,
  CollectionSummary,
  CollectionView,
  CollectionVisibility,
  SelectableCanonicalPlace,
} from "./collection-contract";
import { isCollectionId, isCollectionSlug } from "./collection-validation";

type RpcResponse = { data: unknown; error: { code?: string; message?: string } | null };
type UntypedRpcClient = {
  rpc(name: string, args: Record<string, unknown>): Promise<RpcResponse>;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const string = (value: unknown, max = 1_000) =>
  typeof value === "string" && value.length <= max ? value : null;
const integer = (value: unknown) =>
  Number.isSafeInteger(value) && Number(value) >= 0 ? Number(value) : null;
const visibility = (value: unknown): CollectionVisibility | null =>
  value === "private" || value === "public" ? value : null;
const status = (value: unknown): CollectionStatus | null =>
  value === "active" || value === "archived" || value === "removed" ? value : null;
const provenance = (value: unknown): CollectionProvenanceKind | null =>
  value === "editorial" || value === "member" ? value : null;
const coverTreatment = (value: unknown): CollectionCoverTreatment | null =>
  value === "paper" || value === "atlas" || value === "night" || value === "warm"
    ? value
    : null;

function mapItem(value: unknown): CollectionItem | null {
  if (!isRecord(value)) return null;
  const placeId = string(value.id ?? value.place_id ?? value.placeId, 64);
  const stableKey = string(value.stable_key ?? value.stableKey, 100);
  const slug = string(value.slug, 140);
  const name = string(value.name, 180);
  const editorialSentence = string(
    value.summary ?? value.editorial_sentence ?? value.editorialSentence,
    1_000,
  );
  const note = value.note === null ? null : string(value.note, 500);
  const position = integer(value.position);
  if (
    !isCollectionId(placeId) ||
    !stableKey ||
    !slug ||
    !name ||
    !editorialSentence ||
    (note === null && value.note !== null) ||
    position === null
  )
    return null;
  return { placeId, stableKey, slug, name, editorialSentence, note, position };
}

function mapCollection(value: unknown): CollectionView | null {
  if (!isRecord(value)) return null;
  const id = string(value.id, 64);
  const slug = string(value.slug, 140);
  const title = string(value.title, 140);
  const description = string(value.description, 1_000);
  const rawItems = value.items ?? value.places;
  const itemCount = integer(
    value.item_count ??
      value.itemCount ??
      value.place_count ??
      (Array.isArray(rawItems) ? rawItems.length : undefined),
  );
  const revision = integer(value.revision);
  const collectionVisibility = visibility(value.visibility);
  const collectionStatus = status(value.status);
  const collectionProvenance = provenance(value.provenance_kind ?? value.provenanceKind);
  const collectionCover = coverTreatment(value.cover_treatment ?? value.coverTreatment);
  const curatorLabel = string(value.curator_label ?? value.curatorLabel, 140);
  const isOwner =
    typeof (value.is_owner ?? value.isOwner) === "boolean"
      ? Boolean(value.is_owner ?? value.isOwner)
      : collectionVisibility === "private" && collectionProvenance === "member";
  if (
    !isCollectionId(id) ||
    !isCollectionSlug(slug) ||
    !title ||
    description === null ||
    itemCount === null ||
    revision === null ||
    !collectionVisibility ||
    !collectionStatus ||
    !collectionProvenance ||
    !collectionCover ||
    !curatorLabel
  )
    return null;
  if (!Array.isArray(rawItems)) return null;
  const items = rawItems.map(mapItem);
  if (items.some((item) => item === null)) return null;
  const ordered = items as CollectionItem[];
  if (
    ordered.length !== itemCount ||
    ordered.some((item, index) => item.position !== index) ||
    new Set(ordered.map((item) => item.placeId)).size !== ordered.length
  )
    return null;
  return {
    id,
    slug,
    title,
    description,
    coverTreatment: collectionCover,
    visibility: collectionVisibility,
    status: collectionStatus,
    provenanceKind: collectionProvenance,
    curatorLabel,
    revision,
    itemCount,
    isOwner,
    items: ordered,
  };
}

function mapSummary(value: unknown): CollectionSummary | null {
  if (!isRecord(value)) return null;
  const id = string(value.id, 64);
  const slug = string(value.slug, 140);
  const title = string(value.title, 140);
  const description = string(value.description, 1_000);
  const itemCount = integer(value.item_count ?? value.itemCount ?? value.place_count);
  const revision = integer(value.revision);
  const collectionVisibility = visibility(value.visibility);
  const collectionStatus = status(value.status);
  const collectionProvenance =
    provenance(value.provenance_kind ?? value.provenanceKind) ?? "member";
  const collectionCover =
    coverTreatment(value.cover_treatment ?? value.coverTreatment) ?? "paper";
  const curatorLabel =
    string(value.curator_label ?? value.curatorLabel, 140) ?? "Your collection";
  if (
    !isCollectionId(id) ||
    !isCollectionSlug(slug) ||
    !title ||
    description === null ||
    itemCount === null ||
    revision === null ||
    !collectionVisibility ||
    !collectionStatus ||
    !collectionProvenance ||
    !collectionCover ||
    !curatorLabel
  )
    return null;
  return {
    id,
    slug,
    title,
    description,
    coverTreatment: collectionCover,
    visibility: collectionVisibility,
    status: collectionStatus,
    provenanceKind: collectionProvenance,
    curatorLabel,
    revision,
    itemCount,
  };
}

async function readCollection(view: string, id?: string, slug?: string) {
  const client = (await createSupabaseServerClient()) as unknown as UntypedRpcClient;
  const { data, error } = await client.rpc("collection_read", {
    p_view: view,
    p_id: id,
    p_slug: slug,
  });
  if (error) throw new Error("Collections are temporarily unavailable. Please try again.");
  return data;
}

export const loadPublicCollection = cache(async function loadPublicCollection(
  slug: string,
): Promise<CollectionView | null> {
  if (!isCollectionSlug(slug)) return null;
  const data = await readCollection("detail", undefined, slug);
  if (data === null) return null;
  const collection = mapCollection(data);
  if (!collection) throw new Error("Collections are temporarily unavailable.");
  return collection;
});

export async function loadOwnedCollection(id: string): Promise<CollectionView | null> {
  if (!isCollectionId(id)) return null;
  const collection = mapCollection(await readCollection("detail", id));
  return collection?.provenanceKind === "member" && collection.isOwner ? collection : null;
}

export async function loadAccountCollections(): Promise<CollectionSummary[]> {
  const raw = await readCollection("mine");
  if (!Array.isArray(raw)) throw new Error("Invalid collections response");
  const summaries = raw.map(mapSummary);
  if (summaries.some((summary) => summary === null))
    throw new Error("Invalid collections response");
  return summaries as CollectionSummary[];
}

export async function loadSelectableCanonicalPlaces(): Promise<SelectableCanonicalPlace[]> {
  const data = await readCollection("places");
  if (!Array.isArray(data)) throw new Error("Invalid canonical places response");
  const places = data.flatMap((row) => {
    if (!isRecord(row)) return [];
    const id = string(row.id, 64);
    const stableKey = string(row.stable_key, 100);
    const slug = string(row.slug, 140);
    const name = string(row.name, 180);
    const neighborhood = string(row.neighborhood, 120);
    const category = string(row.category, 80);
    return id && isCollectionId(id) && stableKey && slug && name && neighborhood && category
      ? [{ id, stableKey, slug, name, neighborhood, category }]
      : [];
  });
  return places;
}

function mapCommandResult(value: unknown): CollectionActionResult | null {
  if (!isRecord(value)) return null;
  const id = string(value.id, 64);
  const slug = string(value.slug, 140);
  const revision = integer(value.revision);
  const collectionStatus = status(value.status);
  const duplicate = value.duplicate ?? value.was_duplicate;
  if (
    !isCollectionId(id) ||
    !isCollectionSlug(slug) ||
    revision === null ||
    !collectionStatus ||
    typeof duplicate !== "boolean"
  )
    return null;
  return { status: "success", id, slug, revision, duplicate };
}

function commandPayload(request: CollectionRequest): Record<string, unknown> {
  switch (request.command) {
    case "create":
      return {
        title: request.payload.title,
        description: request.payload.description,
        cover_treatment: request.payload.coverTreatment,
        visibility: request.payload.visibility,
      };
    case "update_metadata":
      return {
        collection_id: request.payload.collectionId,
        expected_revision: request.payload.expectedRevision,
        title: request.payload.title,
        description: request.payload.description,
        cover_treatment: request.payload.coverTreatment,
        visibility: request.payload.visibility,
      };
    case "add_item":
      return {
        collection_id: request.payload.collectionId,
        expected_revision: request.payload.expectedRevision,
        place_id: request.payload.placeId,
        note: request.payload.note,
      };
    case "remove_item":
      return {
        collection_id: request.payload.collectionId,
        expected_revision: request.payload.expectedRevision,
        place_id: request.payload.placeId,
      };
    case "reorder":
      return {
        collection_id: request.payload.collectionId,
        expected_revision: request.payload.expectedRevision,
        place_ids: request.payload.placeIds,
      };
    case "archive":
      return {
        collection_id: request.payload.collectionId,
        expected_revision: request.payload.expectedRevision,
      };
  }
}

function databaseCommand(command: CollectionRequest["command"]): string {
  switch (command) {
    case "update_metadata":
      return "metadata";
    case "add_item":
      return "add";
    case "remove_item":
      return "remove";
    default:
      return command;
  }
}

export async function executeCollectionCommand(
  request: CollectionRequest,
): Promise<CollectionActionResult> {
  try {
    const client = await createSupabaseServerClient();
    const { data: claims, error: identityError } = await client.auth.getClaims();
    if (identityError || typeof claims?.claims?.sub !== "string")
      return {
        status: "error",
        code: "unauthorized",
        message: "Sign in again to manage collections. Your change was not made.",
      };
    const rpc = client as unknown as UntypedRpcClient;
    const { data, error } = await rpc.rpc("collection_command", {
      p_operation_id: request.operationId,
      p_command: databaseCommand(request.command),
      p_payload: commandPayload(request),
    });
    if (error?.code === "42501")
      return {
        status: "error",
        code: "unauthorized",
        message: "This collection is not available to your account.",
      };
    if (error?.code === "40001")
      return {
        status: "error",
        code: "stale",
        message: "This collection changed elsewhere. Reload to use its latest order.",
      };
    if (["22023", "23514", "23505", "P0002"].includes(error?.code ?? ""))
      return {
        status: "error",
        code: "invalid",
        message:
          "That collection change could not be accepted. Check the details and try again.",
      };
    const result = mapCommandResult(data);
    if (error || !result) throw new Error("Invalid collection command result");
    return result;
  } catch {
    return {
      status: "error",
      code: "unavailable",
      message: "We could not confirm this change. Retry safely to check its status.",
    };
  }
}
