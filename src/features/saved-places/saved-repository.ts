import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import { getSupabasePublicConfig } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  visibleSavedIds,
  type SaveIntent,
  type SaveResult,
  type SavedSnapshot,
} from "./saved-contract";

export async function loadSavedSnapshot(
  userId: string | null,
  discoveryIds?: readonly string[],
): Promise<SavedSnapshot> {
  if (!userId) return { ids: [], status: "anonymous", readMs: 0, ownerKey: null };
  const started = performance.now();
  try {
    const supabase = await createSupabaseServerClient();
    let query = supabase
      .from("saved_places")
      .select(
        "saved_at,place_id,places!inner(stable_key,publication_state,moderation_state,verification_status,operating_status)",
      )
      .eq("user_id", userId)
      .order("saved_at", { ascending: false })
      .order("place_id");
    if (discoveryIds) query = query.in("places.stable_key", [...new Set(discoveryIds)]);
    const { data, error } = await query;
    if (error) throw error;
    return {
      ids: visibleSavedIds(data ?? []),
      status: "ready",
      readMs: Number((performance.now() - started).toFixed(2)),
      ownerKey: userId,
    };
  } catch {
    return {
      ids: [],
      status: "unavailable",
      readMs: Number((performance.now() - started).toFixed(2)),
      ownerKey: userId,
    };
  }
}

export async function mutateSavedPlace(
  client: SupabaseClient<Database>,
  input: SaveIntent,
): Promise<SaveResult> {
  const { data, error } = await client.rpc("set_saved_place", {
    p_discovery_id: input.discoveryId,
    p_saved: input.saved,
    p_operation_id: input.operationId,
  });
  if (error?.code === "42501") return { status: "auth-required" };
  if (error?.code === "P0002")
    return { status: "error", message: "This place is no longer available to save." };
  if (error || !data?.[0])
    return { status: "error", message: "We couldn’t update your saved places. Try again." };
  return { status: "success", saved: data[0].is_saved, duplicate: data[0].was_duplicate };
}

export async function saveWithSession(input: SaveIntent): Promise<SaveResult> {
  if (!getSupabasePublicConfig())
    return { status: "error", message: "Saved places are temporarily unavailable." };
  try {
    const client = await createSupabaseServerClient();
    const { data, error } = await client.auth.getClaims();
    if (error || typeof data?.claims?.sub !== "string") return { status: "auth-required" };
    return await mutateSavedPlace(client, input);
  } catch {
    return { status: "error", message: "We couldn’t reach saved places. Try again." };
  }
}
