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
  const payload = (await request
    .json()
    .catch(() => null)) as RecommendationEventPayload | null;
  if (!payload || !isValidPayload(payload)) {
    return Response.json({ error: "invalid_recommendation_event" }, { status: 400 });
  }

  const supabase = await createSupabaseServerClient();
  const { data: claimsData, error: claimsError } = await supabase.auth.getClaims();
  const userId = typeof claimsData?.claims?.sub === "string" ? claimsData.claims.sub : null;
  if (claimsError || !userId) {
    return Response.json({ accepted: false, reason: "anonymous" }, { status: 202 });
  }

  const { data: place, error: placeError } = await supabase
    .from("places")
    .select("id")
    .eq("stable_key", payload.discoveryId)
    .maybeSingle();
  if (placeError || !place) {
    return Response.json({ error: "discovery_unavailable" }, { status: 404 });
  }

  const { error } = await supabase.from("user_place_interactions").insert({
    user_id: userId,
    place_id: place.id,
    event_name: payload.eventName,
    session_id: payload.rankingSessionId,
    lens_key: payload.lensId,
    rank_position: Number(payload.rankPosition),
    ranking_version: RANK_VERSION,
    coarse_context: {
      city: "vilnius",
      location_precision: "city-centre-anchor",
    },
    privacy_safe_metadata: {
      exploration: payload.exploration,
      qualitative_match: payload.qualitativeMatch,
      reason_codes: payload.reasonCodes,
    },
    metadata_version: 1,
    idempotency_key: payload.idempotencyKey,
  });
  if (error?.code === "23505") {
    return Response.json({ accepted: true, duplicate: true });
  }
  if (error) {
    return Response.json({ error: "event_write_failed" }, { status: 503 });
  }
  return Response.json({ accepted: true, duplicate: false }, { status: 201 });
}
