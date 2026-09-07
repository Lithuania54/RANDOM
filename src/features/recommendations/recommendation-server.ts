import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import { verifiedVilniusDiscoveries } from "@/data/seed/vilnius-discoveries";
import {
  DISCOVERY_TRAITS,
  LENS_IDS,
  type Discovery,
  type DiscoveryTrait,
  type LensId,
} from "@/features/discoveries/discovery";
import {
  hasApprovedDiscoveryPresentation,
  hasExactDiscoveryMedia,
} from "@/features/discoveries/discovery-media";
import { mapCanonicalDiscovery } from "@/features/discoveries/canonical-discovery";
import { AUTHORED_VILNIUS_JOURNEY_STOP_IDS } from "@/features/journeys/authored-vilnius-journey";
import {
  FOUR_VERSIONS_OF_VILNIUS_SLUG,
  type AuthoredRoute,
} from "@/features/routes/route-contract";
import { loadAuthoredRoute } from "@/features/routes/route-repository";
import { RANK_CONFIG, RANK_VERSION } from "@/features/recommendations/rank-config";
import { rankDiscoveries, toRankedDiscoveryView } from "@/features/recommendations/ranker";
import type {
  ExploreRankingBundle,
  PersonalizationStatus,
  PlaceTraitEvidence,
  RankCandidate,
  RankedDiscoveryView,
  RankingInteractionEvidence,
  RankingRun,
  RankingSource,
  UserPreferenceEvidence,
} from "@/features/recommendations/ranking-contract";
import type { Database } from "@/lib/supabase/database.types";
import { getSupabasePublicConfig } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

type ProductSupabaseClient = SupabaseClient<Database>;
const traitIds = new Set<string>(DISCOVERY_TRAITS);

export const VILNIUS_RANKING_CONTEXT = {
  location: { longitude: 25.2837, latitude: 54.6848 },
  radiusMeters: RANK_CONFIG.distance.hardRadiusMeters,
} as const;

export interface RankingCandidateLoad {
  candidates: RankCandidate[];
  retrievalMs: number;
  source: RankingSource;
}

export interface RankingReviewRun extends RankingCandidateLoad {
  run: RankingRun;
}

function assertSupported(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

function haversineDistanceMeters(
  left: { longitude: number; latitude: number },
  right: { longitude: number; latitude: number },
): number {
  const radians = Math.PI / 180;
  const latitudeDelta = (right.latitude - left.latitude) * radians;
  const longitudeDelta = (right.longitude - left.longitude) * radians;
  const leftLatitude = left.latitude * radians;
  const rightLatitude = right.latitude * radians;
  const haversine =
    Math.sin(latitudeDelta / 2) ** 2 +
    Math.cos(leftLatitude) * Math.cos(rightLatitude) * Math.sin(longitudeDelta / 2) ** 2;
  return 6_371_000 * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
}

function fallbackCandidate(discovery: Discovery): RankCandidate {
  const distanceMeters = haversineDistanceMeters(
    VILNIUS_RANKING_CONTEXT.location,
    discovery.location,
  );
  return {
    canonicalId: discovery.id,
    discovery,
    distanceMeters,
    eligibility: {
      published: discovery.verificationStatus === "verified",
      verified: discovery.verificationStatus === "verified",
      moderationApproved: true,
      operating: true,
      withinHardRadius: distanceMeters <= VILNIUS_RANKING_CONTEXT.radiusMeters,
      displayComplete:
        hasApprovedDiscoveryPresentation(discovery) &&
        Boolean(discovery.sourceUrl && discovery.secondarySourceUrl),
    },
    placeTraits: discovery.traits.map((trait) => ({
      trait,
      value: 1,
      confidence: null,
      origin: "curated",
      ruleVersion: "seed-traits-v1",
    })),
    qualityEvidence: {
      editorialComplete: discovery.editorialSentence.length >= 28,
      exactPlacePhoto: hasExactDiscoveryMedia(discovery),
      priceContextKnown: discovery.priceContext !== "verify",
      sourceCount: 2,
    },
    communityEvidence: {
      verified: true,
      moderationApproved: true,
      provenanceClass: discovery.communityFlag ? "community" : "curated",
      sourceCount: 2,
    },
  };
}

async function loadPostgisCandidates(
  supabase: ProductSupabaseClient,
): Promise<RankCandidate[]> {
  const { data: rows, error: candidateError } = await supabase.rpc("discoveries_near", {
    p_longitude: VILNIUS_RANKING_CONTEXT.location.longitude,
    p_latitude: VILNIUS_RANKING_CONTEXT.location.latitude,
    p_radius_m: VILNIUS_RANKING_CONTEXT.radiusMeters,
    p_result_limit: 100,
  });
  if (candidateError)
    throw new Error(`PostGIS candidate retrieval failed: ${candidateError.message}`);
  if (!rows) throw new Error("PostGIS candidate retrieval returned no data");

  const canonicalIds = rows.map((row) => row.canonical_id);
  const [placeResult, traitResult, definitionResult] = await Promise.all([
    supabase
      .from("places")
      .select(
        "id, publication_state, moderation_state, verification_status, operating_status, provenance_class",
      )
      .in("id", canonicalIds),
    supabase
      .from("place_traits")
      .select("place_id, trait_id, value, confidence, origin, rule_version")
      .in("place_id", canonicalIds),
    supabase.from("trait_definitions").select("id, stable_key").eq("is_active", true),
  ]);
  if (placeResult.error)
    throw new Error(`Candidate state enrichment failed: ${placeResult.error.message}`);
  if (traitResult.error)
    throw new Error(`Candidate trait enrichment failed: ${traitResult.error.message}`);
  if (definitionResult.error) {
    throw new Error(
      `Trait definition enrichment failed: ${definitionResult.error.message}`,
    );
  }

  const definitions = new Map(
    (definitionResult.data ?? []).map((definition) => [
      definition.id,
      definition.stable_key,
    ]),
  );
  const placeStates = new Map((placeResult.data ?? []).map((place) => [place.id, place]));
  const traitsByPlace = new Map<string, PlaceTraitEvidence[]>();
  for (const traitRow of traitResult.data ?? []) {
    const stableKey = definitions.get(traitRow.trait_id);
    if (!stableKey || !traitIds.has(stableKey)) continue;
    const origin = traitRow.origin;
    if (
      origin !== "curated" &&
      origin !== "source_rule" &&
      origin !== "community" &&
      origin !== "model"
    ) {
      continue;
    }
    const placeTraits = traitsByPlace.get(traitRow.place_id) ?? [];
    placeTraits.push({
      trait: stableKey as DiscoveryTrait,
      value: Number(traitRow.value),
      confidence: traitRow.confidence === null ? null : Number(traitRow.confidence),
      origin,
      ruleVersion: traitRow.rule_version,
    });
    traitsByPlace.set(traitRow.place_id, placeTraits);
  }

  return rows.map((row) => {
    const discovery = mapCanonicalDiscovery(row);
    const placeState = placeStates.get(row.canonical_id);
    assertSupported(placeState, `Missing canonical state for ${row.id}`);
    const provenanceClass = placeState.provenance_class;
    assertSupported(
      provenanceClass === "curated" ||
        provenanceClass === "community" ||
        provenanceClass === "sourced" ||
        provenanceClass === "hybrid",
      `Unsupported provenance class for ${row.id}`,
    );
    const sourceCount =
      Number(Boolean(row.source_url)) + Number(Boolean(row.secondary_source_url));
    return {
      canonicalId: row.canonical_id,
      discovery,
      distanceMeters: row.distance_m,
      eligibility: {
        published: placeState.publication_state === "published",
        verified: placeState.verification_status === "verified",
        moderationApproved: placeState.moderation_state === "approved",
        operating: placeState.operating_status !== "permanently_closed",
        withinHardRadius: row.distance_m <= VILNIUS_RANKING_CONTEXT.radiusMeters,
        displayComplete: hasApprovedDiscoveryPresentation(discovery) && sourceCount === 2,
      },
      placeTraits: (traitsByPlace.get(row.canonical_id) ?? []).sort((left, right) =>
        left.trait.localeCompare(right.trait),
      ),
      qualityEvidence: {
        editorialComplete: row.editorial_summary.length >= 28,
        exactPlacePhoto: row.photo_exact_place,
        priceContextKnown: row.price_context !== "verify",
        sourceCount,
      },
      communityEvidence: {
        verified: placeState.verification_status === "verified",
        moderationApproved: placeState.moderation_state === "approved",
        provenanceClass,
        sourceCount,
      },
    } satisfies RankCandidate;
  });
}

export async function loadRankingCandidates(): Promise<RankingCandidateLoad> {
  const started = performance.now();
  if (getSupabasePublicConfig()) {
    try {
      const supabase = await createSupabaseServerClient();
      const candidates = await loadPostgisCandidates(supabase);
      return {
        candidates,
        retrievalMs: Number((performance.now() - started).toFixed(3)),
        source: "postgis",
      };
    } catch {
      // Explore remains useful if the local/remote data service is unavailable.
    }
  }

  return {
    candidates: verifiedVilniusDiscoveries.map(fallbackCandidate),
    retrievalMs: Number((performance.now() - started).toFixed(3)),
    source: "fixture-fallback",
  };
}

async function loadUserEvidence(
  supabase: ProductSupabaseClient,
  userId: string,
  candidates: readonly RankCandidate[],
): Promise<{
  interactions: RankingInteractionEvidence[];
  preferences: UserPreferenceEvidence[];
}> {
  const [
    { data: preferences, error: preferenceError },
    { data: definitions, error: definitionError },
  ] = await Promise.all([
    supabase
      .from("user_preferences")
      .select("trait_id, value, confidence, source, rule_version")
      .eq("user_id", userId),
    supabase.from("trait_definitions").select("id, stable_key").eq("is_active", true),
  ]);
  if (preferenceError)
    throw new Error(`Preference read failed: ${preferenceError.message}`);
  if (definitionError)
    throw new Error(`Preference vocabulary read failed: ${definitionError.message}`);
  const definitionsById = new Map(
    (definitions ?? []).map((definition) => [definition.id, definition.stable_key]),
  );
  const mappedPreferences = (preferences ?? []).flatMap((preference) => {
    const stableKey = definitionsById.get(preference.trait_id);
    if (
      !stableKey ||
      !traitIds.has(stableKey) ||
      preference.confidence === null ||
      preference.source === "behavior" ||
      (preference.source === "onboarding" &&
        preference.rule_version !== RANK_CONFIG.onboardingVersion)
    ) {
      return [];
    }
    if (preference.source !== "onboarding" && preference.source !== "manual") return [];
    return [
      {
        trait: stableKey as DiscoveryTrait,
        value: Number(preference.value),
        confidence: Number(preference.confidence),
        source: preference.source,
        ruleVersion: preference.rule_version,
      } satisfies UserPreferenceEvidence,
    ];
  });

  const canonicalToStable = new Map(
    candidates.map((candidate) => [candidate.canonicalId, candidate.discovery.id]),
  );
  const canonicalIds = [...canonicalToStable.keys()].filter((id) =>
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id),
  );
  let mappedInteractions: RankingInteractionEvidence[] = [];
  if (canonicalIds.length) {
    const [{ data: interactions, error: interactionError }, savedResult] =
      await Promise.all([
        supabase
          .from("user_place_interactions")
          .select("place_id, event_name, occurred_at")
          .eq("user_id", userId)
          .in("place_id", canonicalIds)
          .order("occurred_at", { ascending: false })
          .limit(500),
        supabase
          .from("saved_places")
          .select("place_id,saved_at")
          .eq("user_id", userId)
          .in("place_id", canonicalIds),
      ]);
    if (!interactionError) {
      mappedInteractions = (interactions ?? []).flatMap((interaction) => {
        const discoveryId = canonicalToStable.get(interaction.place_id);
        const eventName = interaction.event_name;
        // Current state, not bounded event-log replay, is authoritative for saves.
        if (eventName === "discovery_saved" || eventName === "discovery_unsaved") return [];
        if (
          !discoveryId ||
          (eventName !== "discovery_impression" &&
            eventName !== "discovery_opened" &&
            eventName !== "discovery_liked" &&
            eventName !== "discovery_disliked" &&
            eventName !== "discovery_dismissed" &&
            eventName !== "discovery_visited" &&
            eventName !== "route_started")
        ) {
          return [];
        }
        return [{ discoveryId, eventName, occurredAt: interaction.occurred_at }];
      });
    }
    if (!savedResult.error) {
      mappedInteractions.push(
        ...(savedResult.data ?? []).flatMap((row) => {
          const discoveryId = canonicalToStable.get(row.place_id);
          return discoveryId
            ? [
                {
                  discoveryId,
                  eventName: "discovery_saved" as const,
                  occurredAt: row.saved_at,
                },
              ]
            : [];
        }),
      );
    }
  }

  return { preferences: mappedPreferences, interactions: mappedInteractions };
}

function runForLens(
  load: RankingCandidateLoad,
  lensId: LensId,
  preferences: readonly UserPreferenceEvidence[],
  interactions: readonly RankingInteractionEvidence[],
  selectedDiscoveryId: string | null,
): RankingRun {
  const run = rankDiscoveries({
    candidates: load.candidates,
    context: { ...VILNIUS_RANKING_CONTEXT, lensId },
    interactions,
    limit: RANK_CONFIG.output.defaultLimit,
    preferences,
    selectedDiscoveryId,
  });
  run.timings.candidateRetrievalMs = load.retrievalMs;
  run.timings.totalMs = Number(
    (load.retrievalMs + run.timings.featureCalculationMs + run.timings.rerankMs).toFixed(3),
  );
  return run;
}

function buildJourneyStops(
  candidates: readonly RankCandidate[],
  orderedStopIds: readonly string[] = AUTHORED_VILNIUS_JOURNEY_STOP_IDS,
): RankedDiscoveryView[] {
  const byId = new Map(candidates.map((candidate) => [candidate.discovery.id, candidate]));
  const journeyCandidates = orderedStopIds.flatMap((id) => {
    const candidate = byId.get(id);
    return candidate ? [candidate] : [];
  });
  const resultById = new Map(
    rankDiscoveries({
      candidates: journeyCandidates,
      context: { ...VILNIUS_RANKING_CONTEXT, lensId: "for-you" },
      limit: journeyCandidates.length,
    }).results.map((result) => [result.discovery.id, result]),
  );
  return orderedStopIds.flatMap((id, index) => {
    const result = resultById.get(id);
    if (!result) return [];
    return [{ ...toRankedDiscoveryView(result), rank: index + 1 }];
  });
}

export async function createExploreRankingBundle(
  selectedSlug?: string,
  options?: { simulatePreferenceFailure?: boolean },
): Promise<ExploreRankingBundle> {
  const [load, authoredRoute] = await Promise.all([
    loadRankingCandidates(),
    loadAuthoredRoute(FOUR_VERSIONS_OF_VILNIUS_SLUG),
  ]);
  const selectedDiscoveryId =
    load.candidates.find((candidate) => candidate.discovery.slug === selectedSlug)
      ?.discovery.id ?? null;
  let preferences: UserPreferenceEvidence[] = [];
  let interactions: RankingInteractionEvidence[] = [];
  let personalizationStatus: PersonalizationStatus = "anonymous";

  if (getSupabasePublicConfig()) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.getClaims();
    const userId = typeof data?.claims?.sub === "string" ? data.claims.sub : null;
    if (!error && userId) {
      personalizationStatus = "authenticated-no-evidence";
      try {
        if (options?.simulatePreferenceFailure) {
          throw new Error("Simulated development-only preference failure");
        }
        const evidence = await loadUserEvidence(supabase, userId, load.candidates);
        preferences = evidence.preferences;
        interactions = evidence.interactions;
        if (preferences.length) personalizationStatus = "personalized";
      } catch {
        personalizationStatus = "preference-fallback";
      }
    }
  }

  const rankedByLens = Object.fromEntries(
    LENS_IDS.map((lensId) => [
      lensId,
      runForLens(load, lensId, preferences, interactions, selectedDiscoveryId).results.map(
        toRankedDiscoveryView,
      ),
    ]),
  ) as Record<LensId, RankedDiscoveryView[]>;

  return {
    journey: journeyMetadata(authoredRoute),
    journeyStops: buildJourneyStops(
      load.candidates,
      authoredRoute?.stops.flatMap((stop) => (stop.place ? [stop.place.id] : [])) ??
        AUTHORED_VILNIUS_JOURNEY_STOP_IDS,
    ),
    personalizationStatus,
    rankedByLens,
    rankVersion: RANK_VERSION,
    source: load.source,
  };
}

function journeyMetadata(route: AuthoredRoute | null) {
  return {
    expectedDurationMinutes: route?.expectedDurationMinutes ?? 210,
    pathKind: route?.pathKind ?? "story-connector",
    pathCoordinates: route?.pathCoordinates ?? null,
    slug: route?.slug ?? FOUR_VERSIONS_OF_VILNIUS_SLUG,
    summary:
      route?.summary ??
      "A former prison, a contemporary museum, a riverside art incubator, and a garden ending.",
    title: route?.title ?? "Four versions of Vilnius",
  };
}

export async function runRankingReview(
  lensId: LensId,
  preferences: readonly UserPreferenceEvidence[],
): Promise<RankingReviewRun> {
  const load = await loadRankingCandidates();
  return {
    ...load,
    run: runForLens(load, lensId, preferences, [], null),
  };
}
