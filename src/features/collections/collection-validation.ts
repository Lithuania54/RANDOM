import {
  COLLECTION_COVER_TREATMENTS,
  COLLECTION_VISIBILITIES,
  type CollectionRequest,
} from "./collection-contract";

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const isCollectionId = (value: unknown): value is string =>
  typeof value === "string" && uuidPattern.test(value);

export const isCollectionSlug = (value: unknown): value is string =>
  typeof value === "string" && value.length <= 140 && slugPattern.test(value);

const object = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const ownKeysOnly = (value: Record<string, unknown>, allowed: string[]) =>
  Object.keys(value).every((key) => allowed.includes(key));
const boundedText = (value: unknown, min: number, max: number) =>
  typeof value === "string" &&
  value === value.trim() &&
  value.length >= min &&
  value.length <= max &&
  !/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(value);
const revision = (value: unknown) => Number.isSafeInteger(value) && Number(value) >= 0;
const oneOf = (values: readonly string[], value: unknown) =>
  typeof value === "string" && values.includes(value);

function validMetadata(value: Record<string, unknown>, includeIdentity: boolean) {
  const allowed = [
    ...(includeIdentity ? ["collectionId", "expectedRevision"] : []),
    "title",
    "description",
    "coverTreatment",
    "visibility",
  ];
  return (
    ownKeysOnly(value, allowed) &&
    (!includeIdentity ||
      (isCollectionId(value.collectionId) && revision(value.expectedRevision))) &&
    boundedText(value.title, 2, 140) &&
    boundedText(value.description, 0, 1_000) &&
    oneOf(COLLECTION_COVER_TREATMENTS, value.coverTreatment) &&
    oneOf(COLLECTION_VISIBILITIES, value.visibility)
  );
}

function validPayload(command: unknown, payload: Record<string, unknown>) {
  switch (command) {
    case "create":
      return validMetadata(payload, false);
    case "update_metadata":
      return validMetadata(payload, true);
    case "add_item":
      return (
        ownKeysOnly(payload, ["collectionId", "expectedRevision", "placeId", "note"]) &&
        isCollectionId(payload.collectionId) &&
        revision(payload.expectedRevision) &&
        isCollectionId(payload.placeId) &&
        boundedText(payload.note, 0, 500)
      );
    case "remove_item":
      return (
        ownKeysOnly(payload, ["collectionId", "expectedRevision", "placeId"]) &&
        isCollectionId(payload.collectionId) &&
        revision(payload.expectedRevision) &&
        isCollectionId(payload.placeId)
      );
    case "reorder": {
      const ids = payload.placeIds;
      return (
        ownKeysOnly(payload, ["collectionId", "expectedRevision", "placeIds"]) &&
        isCollectionId(payload.collectionId) &&
        revision(payload.expectedRevision) &&
        Array.isArray(ids) &&
        ids.length <= 100 &&
        ids.every(isCollectionId) &&
        new Set(ids).size === ids.length
      );
    }
    case "archive":
      return (
        ownKeysOnly(payload, ["collectionId", "expectedRevision"]) &&
        isCollectionId(payload.collectionId) &&
        revision(payload.expectedRevision)
      );
    default:
      return false;
  }
}

export function validateCollectionRequest(
  input: unknown,
): { valid: true; value: CollectionRequest } | { valid: false; message: string } {
  const failure = {
    valid: false as const,
    message:
      "Check the collection details, place, and current revision before trying again.",
  };
  if (
    !object(input) ||
    !ownKeysOnly(input, ["command", "payload", "operationId"]) ||
    !isCollectionId(input.operationId) ||
    !object(input.payload)
  )
    return failure;
  try {
    if (
      JSON.stringify(input).length > 16_000 ||
      !validPayload(input.command, input.payload)
    )
      return failure;
  } catch {
    return failure;
  }
  return { valid: true, value: input as CollectionRequest };
}
