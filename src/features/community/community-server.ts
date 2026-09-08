import "server-only";
import { cache } from "react";
import { notFound } from "next/navigation";
import { requireCurrentAccount } from "@/features/auth/authorization";
import type { Database } from "@/lib/supabase/database.types";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type {
  CanonicalCommunityPlace,
  CommunityActionResult,
  CommunityHome,
  CommunityKind,
  CommunityPlace,
  CommunityRequest,
  CommunitySubmission,
  ModerationDetail,
  ModerationQueue,
} from "./community-contract";
import { findDuplicateHints, isCommunityId } from "./community-validation";

async function readCommunity<T>(
  view: string,
  id: string | null = null,
  kind: string | null = null,
): Promise<T> {
  const client = await createSupabaseServerClient();
  const args = {
    p_view: view,
    // Send the complete SQL signature. Omitting defaulted arguments can make
    // PostgREST resolve a cached partial call under the wrong execute boundary.
    p_id: id,
    p_kind: kind,
  } as unknown as Database["public"]["Functions"]["community_read"]["Args"];
  const { data, error } = await client.rpc("community_read", args);
  if (error)
    throw new Error("Community evidence is temporarily unavailable. Please try again.");
  // The database constructs each audience-specific DTO explicitly; never serialize raw rows.
  return data as unknown as T;
}

export const loadCommunityHome = () => readCommunity<CommunityHome>("home");
export const loadCommunitySubmission = (id: string) =>
  isCommunityId(id)
    ? readCommunity<CommunitySubmission | null>("submission", id)
    : Promise.resolve(null);
export const loadCommunityPlace = (placeId: string) =>
  readCommunity<CommunityPlace>("place", placeId);
export const loadModerationQueue = () => readCommunity<ModerationQueue>("moderation");
export const loadModerationDetail = (kind: CommunityKind, id: string) =>
  isCommunityId(id)
    ? readCommunity<ModerationDetail | null>("moderation_item", id, kind)
    : Promise.resolve(null);

export async function requireModerator(returnTo: string): Promise<void> {
  await requireCurrentAccount(returnTo);
  const client = await createSupabaseServerClient();
  const { data, error } = await client.rpc("is_current_moderator");
  if (error || !data) notFound();
}

// Request-local cache only. Community forms use the current canonical base, not fixture metadata.
export const loadCommunityCanonicalPlaces = cache(
  async (): Promise<CanonicalCommunityPlace[]> => {
    const client = await createSupabaseServerClient();
    const [spatial, canonical] = await Promise.all([
      client.rpc("discoveries_near", {
        p_longitude: 25.2837,
        p_latitude: 54.6848,
        p_radius_m: 50_000,
        p_result_limit: 100,
      }),
      client
        .from("places")
        .select(
          "id,slug,canonical_name,category,editorial_summary,official_address,operating_status,updated_at",
        )
        .eq("publication_state", "published")
        .eq("moderation_state", "approved")
        .eq("verification_status", "verified")
        .neq("operating_status", "permanently_closed")
        .order("id")
        .limit(100),
    ]);
    if (spatial.error || canonical.error)
      throw new Error("Place evidence is temporarily unavailable.");
    const coordinates = new Map((spatial.data ?? []).map((row) => [row.canonical_id, row]));
    return (canonical.data ?? []).flatMap((row) => {
      const point = coordinates.get(row.id);
      return point
        ? [
            {
              id: row.id,
              slug: row.slug,
              name: row.canonical_name,
              category: row.category,
              editorial_summary: row.editorial_summary,
              official_address: row.official_address,
              operating_status: row.operating_status,
              updated_at: row.updated_at,
              longitude: point.longitude,
              latitude: point.latitude,
            },
          ]
        : [];
    });
  },
);

export async function loadCommunityCanonicalPlace(slug: string) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length > 120) return null;
  return (
    (await loadCommunityCanonicalPlaces()).find((place) => place.slug === slug) ?? null
  );
}

export async function findCommunityDuplicates(input: {
  name: string;
  longitude: number | null;
  latitude: number | null;
}) {
  const [places, home] = await Promise.all([
    loadCommunityCanonicalPlaces(),
    loadCommunityHome(),
  ]);
  return findDuplicateHints(input.name, input.longitude, input.latitude, [
    ...places.map((place) => ({
      ...place,
      kind: "place" as const,
      href: `/discoveries/${place.slug}`,
    })),
    ...[...home.submissions, ...home.proposals]
      .filter(
        (item) =>
          item.submission_type === "new_place" &&
          ["draft", "submitted", "under_review", "needs_changes"].includes(item.state),
      )
      .map((item) => ({
        id: item.id,
        name: item.proposed_fields.name ?? "",
        longitude: item.longitude,
        latitude: item.latitude,
        kind: "submission" as const,
        href: `/contribute/proposals/${item.id}`,
      })),
  ]);
}

export async function executeCommunityCommand(
  request: CommunityRequest,
): Promise<CommunityActionResult> {
  try {
    const client = await createSupabaseServerClient();
    const { data: claims, error: identityError } = await client.auth.getClaims();
    if (identityError || !claims?.claims?.sub)
      return {
        status: "error",
        code: "unauthorized",
        message: "Sign in again to continue. Your text has not been submitted.",
      };
    const { data, error } = await client.rpc("community_command", {
      p_operation_id: request.operationId,
      p_command: request.command,
      p_payload: request.payload,
    });
    if (error) {
      if (error.code === "42501")
        return {
          status: "error",
          code: "unauthorized",
          message: "This action is not permitted for your account or this item.",
        };
      if (error.code === "40001")
        return {
          status: "error",
          code: "stale",
          message:
            "This item or its canonical base changed. Reload and review the latest version before trying again.",
        };
      if (["P0001", "P0003", "54000", "53300"].includes(error.code))
        return {
          status: "error",
          code: "rate-limited",
          message: "You have reached the contribution limit. Please try again later.",
        };
      if (["22023", "23514", "23505", "P0002"].includes(error.code))
        return {
          status: "error",
          code: "invalid",
          message:
            "Check the fields and current item state. This update could not be accepted.",
        };
      return {
        status: "error",
        code: "unavailable",
        message: "We could not confirm this change. Retry safely to check its status.",
      };
    }
    const result = data as unknown as {
      id: string;
      state: string;
      revision: number;
      duplicate: boolean;
    };
    if (
      !result ||
      !isCommunityId(result.id) ||
      typeof result.state !== "string" ||
      !Number.isInteger(result.revision)
    )
      throw new Error("Invalid community response");
    return { status: "success", ...result };
  } catch {
    return {
      status: "error",
      code: "unavailable",
      message:
        "The connection ended before confirmation. Retry safely with the same request.",
    };
  }
}
