import { isLensId } from "@/features/discoveries/discovery";
import { RANK_VERSION } from "@/features/recommendations/rank-config";
import type { QualitativeMatch } from "@/features/recommendations/ranking-contract";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const eventNames = new Set([
  "discovery_impression",
  "discovery_opened",
  "discovery_dismissed",
]);
const qualitativeMatches = new Set<QualitativeMatch>([
  "strong",
  "worth-a-look",
  "different-direction",
]);
const reasonCodes = new Set([
  "taste_trait_match",
  "lens_trait_fit",
  "nearby_distance",
  "curated_evidence",
  "novel_direction",
  "recently_less_seen",
  "behavior_signal",
]);
const stableIdPattern = /^vno-\d{3}$/;
const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const payloadKeys = new Set([
  "discoveryId",
  "eventName",
  "exploration",
  "idempotencyKey",
  "lensId",
  "qualitativeMatch",
  "rankPosition",
  "rankingSessionId",
  "rankVersion",
  "reasonCodes",
]);

interface RecommendationEventPayload {
  discoveryId?: unknown;
  eventName?: unknown;
  exploration?: unknown;
  idempotencyKey?: unknown;
  lensId?: unknown;
  qualitativeMatch?: unknown;
  rankPosition?: unknown;
  rankingSessionId?: unknown;
  rankVersion?: unknown;
  reasonCodes?: unknown;
}

interface ValidRecommendationEventPayload {
  discoveryId: string;
  eventName: "discovery_impression" | "discovery_opened" | "discovery_dismissed";
  exploration: boolean;
  idempotencyKey: string;
  lensId: string;
  qualitativeMatch: QualitativeMatch;
  rankPosition: number;
  rankingSessionId: string;
  rankVersion: typeof RANK_VERSION;
  reasonCodes: string[];
}

function isValidPayload(
  payload: RecommendationEventPayload,
): payload is RecommendationEventPayload & ValidRecommendationEventPayload {
  return (
    Object.keys(payload).length === payloadKeys.size &&
    Object.keys(payload).every((key) => payloadKeys.has(key)) &&
    typeof payload.discoveryId === "string" &&
    stableIdPattern.test(payload.discoveryId) &&
    typeof payload.eventName === "string" &&
    eventNames.has(payload.eventName) &&
    typeof payload.exploration === "boolean" &&
    typeof payload.idempotencyKey === "string" &&
    payload.idempotencyKey.length <= 220 &&
    typeof payload.lensId === "string" &&
    isLensId(payload.lensId) &&
    typeof payload.qualitativeMatch === "string" &&
    qualitativeMatches.has(payload.qualitativeMatch as QualitativeMatch) &&
    Number.isInteger(payload.rankPosition) &&
    Number(payload.rankPosition) >= 1 &&
    Number(payload.rankPosition) <= 15 &&
    typeof payload.rankingSessionId === "string" &&
    uuidPattern.test(payload.rankingSessionId) &&
    payload.rankVersion === RANK_VERSION &&
    Array.isArray(payload.reasonCodes) &&
    payload.reasonCodes.length >= 1 &&
    payload.reasonCodes.length <= 3 &&
    payload.reasonCodes.every((code) => typeof code === "string" && reasonCodes.has(code))
  );
}

export async function POST(request: Request) {
  if (Number(request.headers.get("content-length") ?? 0) > 4_096) {
    return Response.json({ error: "invalid_recommendation_event" }, { status: 413 });
  }
  const body = await request.text();
  if (new TextEncoder().encode(body).byteLength > 4_096) {
    return Response.json({ error: "invalid_recommendation_event" }, { status: 413 });
  }
  let payload: RecommendationEventPayload | null = null;
  try {
    payload = JSON.parse(body) as RecommendationEventPayload;
  } catch {
    // Invalid JSON and empty bodies share the same non-sensitive response.
  }
  if (!payload || !isValidPayload(payload)) {
    return Response.json({ error: "invalid_recommendation_event" }, { status: 400 });
  }

  try {
    const supabase = await createSupabaseServerClient();
    const { data: claimsData, error: claimsError } = await supabase.auth.getClaims();
    const userId =
      typeof claimsData?.claims?.sub === "string" ? claimsData.claims.sub : null;
    if (claimsError || !userId) {
      return Response.json({ accepted: false, reason: "anonymous" }, { status: 202 });
    }

    const { data, error } = await supabase.rpc("record_recommendation_event", {
      p_operation_id: payload.idempotencyKey,
      p_event_name: payload.eventName,
      p_stable_key: payload.discoveryId,
      p_session_id: payload.rankingSessionId,
      p_lens_key: payload.lensId,
      p_rank_position: payload.rankPosition,
      p_ranking_version: payload.rankVersion,
      p_exploration: payload.exploration,
      p_qualitative_match: payload.qualitativeMatch,
      p_reason_codes: payload.reasonCodes,
    });
    if (error?.code === "P0001") {
      return Response.json({ error: "event_rate_limited" }, { status: 429 });
    }
    if (error?.code === "P0002") {
      return Response.json({ error: "discovery_unavailable" }, { status: 404 });
    }
    if (error || !data || typeof data !== "object") {
      console.error("[recommendations] Event RPC failed.");
      return Response.json({ error: "event_write_failed" }, { status: 503 });
    }
    const result = data as { accepted?: unknown; duplicate?: unknown };
    return Response.json(
      { accepted: result.accepted === true, duplicate: result.duplicate === true },
      { status: result.duplicate === true ? 200 : 201 },
    );
  } catch {
    console.error("[recommendations] Event ingestion unavailable.");
    return Response.json({ error: "event_write_failed" }, { status: 503 });
  }
}
