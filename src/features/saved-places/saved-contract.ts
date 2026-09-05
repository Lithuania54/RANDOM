export interface SavedSnapshot {
  ownerKey: string | null;
  ids: string[];
  status: "ready" | "anonymous" | "unavailable";
  readMs: number;
}
export interface SaveIntent {
  discoveryId: string;
  saved: boolean;
  operationId: string;
}
export type SaveResult =
  | { status: "success"; saved: boolean; duplicate: boolean }
  | { status: "auth-required" }
  | { status: "error"; message: string };

export function isSaveIntent(input: unknown): input is SaveIntent {
  if (!input || typeof input !== "object") return false;
  const value = input as Partial<SaveIntent>;
  return (
    typeof value.discoveryId === "string" &&
    /^vno-\d{3}$/.test(value.discoveryId) &&
    typeof value.saved === "boolean" &&
    typeof value.operationId === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      value.operationId,
    )
  );
}

export function visibleSavedIds(
  rows: readonly {
    places: {
      stable_key: string;
      publication_state: string;
      moderation_state: string;
      verification_status: string;
      operating_status: string;
    };
  }[],
): string[] {
  return rows
    .filter(
      ({ places: p }) =>
        p.publication_state === "published" &&
        p.moderation_state === "approved" &&
        p.verification_status === "verified" &&
        p.operating_status !== "permanently_closed",
    )
    .map(({ places }) => places.stable_key);
}
