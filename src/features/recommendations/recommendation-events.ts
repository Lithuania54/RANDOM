"use client";

import type { LensId } from "@/features/discoveries/discovery";
import type {
  RankedDiscoveryView,
  RankReasonCode,
} from "@/features/recommendations/ranking-contract";

export type RecommendationEventName =
  "discovery_impression" | "discovery_opened" | "discovery_dismissed";

const sessionStorageKey = "vilnius-ranking-session-v1";

function getRankingSessionId(): string {
  const stored = window.sessionStorage.getItem(sessionStorageKey);
  if (stored) return stored;
  const created = crypto.randomUUID();
  window.sessionStorage.setItem(sessionStorageKey, created);
  return created;
}

export function reasonCodeName(reason: RankReasonCode): RankReasonCode["code"] {
  return reason.code;
}

export async function recordRecommendationEvent(
  eventName: RecommendationEventName,
  discovery: RankedDiscoveryView,
  lensId: LensId,
): Promise<void> {
  try {
    const rankingSessionId = getRankingSessionId();
    const idempotencyKey = [
      rankingSessionId,
      discovery.rankVersion,
      lensId,
      discovery.id,
      eventName,
    ].join(":");
    await fetch("/api/recommendation-events", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        eventName,
        discoveryId: discovery.id,
        exploration: discovery.exploration,
        idempotencyKey,
        lensId,
        qualitativeMatch: discovery.qualitativeMatch,
        rankPosition: discovery.rank,
        rankingSessionId,
        rankVersion: discovery.rankVersion,
        reasonCodes: discovery.reasonCodes.map(reasonCodeName),
      }),
      keepalive: true,
    });
  } catch {
    // Ranking instrumentation must never interrupt discovery.
  }
}
