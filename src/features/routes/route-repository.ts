import "server-only";
import { cache } from "react";

import { verifiedVilniusDiscoveries } from "@/data/seed/vilnius-discoveries";
import type { Discovery, GeographicPoint } from "@/features/discoveries/discovery";
import { getSupabasePublicConfig } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

import {
  FOUR_VERSIONS_OF_VILNIUS_SLUG,
  FOUR_VERSIONS_OF_VILNIUS_STOP_IDS,
  isRouteCoordinate,
  isRouteSlug,
  type AuthoredRoute,
  type RouteCoordinate,
} from "./route-contract";

interface RouteReadPoint {
  dwell_minutes: number | null;
  id: string;
  latitude: number;
  longitude: number;
  place_key: string | null;
  place_name: string | null;
  position: number;
  stop_note: string | null;
}

interface RouteReadResult {
  curator_label: string | null;
  expected_distance_m: number | null;
  expected_duration_minutes: number | null;
  estimate_note: string | null;
  geometry_length_m: number | null;
  id: string;
  path?: unknown | null;
  path_coordinates?: unknown | null;
  path_semantics: "authored_path" | "story_connector" | "authored_story";
  points: RouteReadPoint[];
  provenance_kind: "editorial" | "member";
  slug: string;
  summary: string;
  title: string;
}

type RouteReader = {
  rpc: (
    functionName: "route_read",
    arguments_: { p_id: null; p_slug: string },
  ) => Promise<{ data: unknown; error: unknown }>;
};

function fixtureRoute(): AuthoredRoute {
  const discoveries = new Map(verifiedVilniusDiscoveries.map((place) => [place.id, place]));
  return {
    curatorLabel: "Vilnius discovery editors",
    id: "editorial-four-versions-of-vilnius",
    expectedDistanceMeters: null,
    expectedDurationMinutes: 210,
    estimateNote: "Editorial time estimate for experiencing all four stops.",
    geometryLengthMeters: null,
    pathCoordinates: null,
    pathKind: "story-connector",
    provenance: "editorial",
    slug: FOUR_VERSIONS_OF_VILNIUS_SLUG,
    summary:
      "A former prison, a contemporary museum, a riverside art incubator, and a garden ending.",
    title: "Four versions of Vilnius",
    stops: FOUR_VERSIONS_OF_VILNIUS_STOP_IDS.flatMap((id, index) => {
      const place = discoveries.get(id);
      return place
        ? [
            {
              dwellMinutes: null,
              id: `fixture-${id}`,
              label: place.name,
              location: place.location,
              note: null,
              place,
              position: index + 1,
            },
          ]
        : [];
    }),
  };
}

function asPath(value: unknown): RouteCoordinate[] | null {
  if (Array.isArray(value)) {
    const coordinates = value.filter(isRouteCoordinate);
    return coordinates.length >= 2 && coordinates.length === value.length
      ? coordinates
      : null;
  }
  if (
    !value ||
    typeof value !== "object" ||
    !("type" in value) ||
    value.type !== "LineString" ||
    !("coordinates" in value) ||
    !Array.isArray(value.coordinates)
  ) {
    return null;
  }
  const coordinates = value.coordinates.filter(isRouteCoordinate);
  return coordinates.length >= 2 && coordinates.length === value.coordinates.length
    ? coordinates
    : null;
}

function isPoint(value: unknown): value is RouteReadPoint {
  if (!value || typeof value !== "object") return false;
  const point = value as Partial<RouteReadPoint>;
  return (
    Number.isInteger(point.position) &&
    typeof point.id === "string" &&
    Number.isFinite(point.longitude) &&
    (point.longitude ?? 181) >= -180 &&
    (point.longitude ?? 181) <= 180 &&
    Number.isFinite(point.latitude) &&
    (point.latitude ?? 91) >= -90 &&
    (point.latitude ?? 91) <= 90
  );
}

function isRouteReadResult(value: unknown): value is RouteReadResult {
  if (!value || typeof value !== "object") return false;
  const route = value as Partial<RouteReadResult>;
  return (
    typeof route.id === "string" &&
    typeof route.slug === "string" &&
    typeof route.title === "string" &&
    typeof route.summary === "string" &&
    (route.curator_label === null || typeof route.curator_label === "string") &&
    (route.estimate_note === null || typeof route.estimate_note === "string") &&
    (route.geometry_length_m === null || Number.isFinite(route.geometry_length_m)) &&
    (route.provenance_kind === "editorial" || route.provenance_kind === "member") &&
    (route.path_semantics === "authored_path" ||
      route.path_semantics === "story_connector" ||
      route.path_semantics === "authored_story") &&
    Array.isArray(route.points) &&
    route.points.length >= 2 &&
    route.points.every(isPoint)
  );
}

function mapRouteRead(route: RouteReadResult): AuthoredRoute {
  const discoveries = new Map(verifiedVilniusDiscoveries.map((place) => [place.id, place]));
  const pathCoordinates =
    route.path_semantics === "authored_path"
      ? asPath(route.path ?? route.path_coordinates)
      : null;
  if (route.path_semantics === "authored_path" && !pathCoordinates) {
    throw new Error("An authored route path must contain valid coordinates.");
  }
  return {
    curatorLabel: route.curator_label,
    expectedDistanceMeters: route.expected_distance_m,
    expectedDurationMinutes: route.expected_duration_minutes,
    estimateNote: route.estimate_note,
    geometryLengthMeters: route.geometry_length_m,
    id: route.id,
    pathCoordinates,
    pathKind:
      route.path_semantics === "authored_path" ? "authored-path" : "story-connector",
    provenance: route.provenance_kind,
    slug: route.slug,
    stops: [...route.points]
      .sort((left, right) => left.position - right.position)
      .map((point) => {
        const canonicalSnapshot: Discovery | null = point.place_key
          ? (discoveries.get(point.place_key) ?? null)
          : null;
        const location: GeographicPoint = {
          longitude: point.longitude,
          latitude: point.latitude,
        };
        const place: Discovery | null = canonicalSnapshot
          ? {
              ...canonicalSnapshot,
              location,
              name: point.place_name ?? canonicalSnapshot.name,
            }
          : null;
        return {
          dwellMinutes: point.dwell_minutes,
          id: point.id,
          label: point.place_name,
          location,
          note: point.stop_note,
          place,
          position: point.position + 1,
        };
      }),
    summary: route.summary,
    title: route.title,
  };
}

export const loadAuthoredRoute = cache(async function loadAuthoredRoute(
  slug: string,
): Promise<AuthoredRoute | null> {
  if (!isRouteSlug(slug)) return null;
  if (!getSupabasePublicConfig()) {
    throw new Error("Routes are temporarily unavailable.");
  }

  try {
    const supabase = (await createSupabaseServerClient()) as unknown as RouteReader;
    // The security-definer read boundary applies public/owner visibility and resolves safe points.
    const { data, error } = await supabase.rpc("route_read", { p_id: null, p_slug: slug });
    if (error) throw new Error("Routes are temporarily unavailable.");
    if (data === null) return null;
    if (!isRouteReadResult(data)) throw new Error("Routes are temporarily unavailable.");
    return mapRouteRead(data);
  } catch (error) {
    console.error("[routes] Public route read failed.");
    throw error instanceof Error
      ? new Error("Routes are temporarily unavailable.")
      : new Error("Routes are temporarily unavailable.");
  }
});

/**
 * Explore may keep its frozen Stage 11 journey during a dependency outage. A successful
 * null read is authoritative, so an unpublished route is never resurrected by fixtures.
 */
export async function loadExploreAuthoredRoute(): Promise<AuthoredRoute | null> {
  if (!getSupabasePublicConfig()) return fixtureRoute();
  try {
    return await loadAuthoredRoute(FOUR_VERSIONS_OF_VILNIUS_SLUG);
  } catch {
    return fixtureRoute();
  }
}
