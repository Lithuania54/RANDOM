import type { Discovery, GeographicPoint } from "@/features/discoveries/discovery";
import type { WorldDiscovery } from "@/features/world/world-discovery";

export const FOUR_VERSIONS_OF_VILNIUS_SLUG = "four-versions-of-vilnius";
export const FOUR_VERSIONS_OF_VILNIUS_STOP_IDS = [
  "vno-004",
  "vno-002",
  "vno-010",
  "vno-011",
] as const;

export type RouteCoordinate = readonly [longitude: number, latitude: number];

export interface AuthoredRouteStop {
  dwellMinutes: number | null;
  id: string;
  label: string | null;
  location: GeographicPoint;
  note: string | null;
  place: Discovery | null;
  position: number;
}

export interface AuthoredRoute {
  curatorLabel: string | null;
  expectedDistanceMeters: number | null;
  expectedDurationMinutes: number | null;
  estimateNote: string | null;
  geometryLengthMeters: number | null;
  id: string;
  pathCoordinates: RouteCoordinate[] | null;
  pathKind: "authored-path" | "story-connector";
  provenance: "editorial" | "member";
  slug: string;
  stops: AuthoredRouteStop[];
  summary: string;
  title: string;
}

export function routeStopWorldId(stop: AuthoredRouteStop): string {
  return stop.place?.id ?? `route-stop-${stop.id}`;
}

export function isRouteSlug(slug: string): boolean {
  return slug.length <= 160 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug);
}

export function isRouteCoordinate(value: unknown): value is RouteCoordinate {
  return (
    Array.isArray(value) &&
    value.length === 2 &&
    typeof value[0] === "number" &&
    Number.isFinite(value[0]) &&
    value[0] >= -180 &&
    value[0] <= 180 &&
    typeof value[1] === "number" &&
    Number.isFinite(value[1]) &&
    value[1] >= -90 &&
    value[1] <= 90
  );
}

export function routeStopsToWorldDiscoveries(
  stops: readonly AuthoredRouteStop[],
): WorldDiscovery[] {
  return stops.map((stop) =>
    stop.place
      ? { ...stop.place, location: stop.location }
      : {
          id: routeStopWorldId(stop),
          location: stop.location,
          name: stop.label ?? "Geographic stop",
        },
  );
}

export function routeEstimateLabel(minutes: number | null): string {
  if (minutes === null) return "Editorial duration estimate unavailable";
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  const duration =
    hours && remainder
      ? `${hours} hr ${remainder} min`
      : hours
        ? `${hours} hr`
        : `${remainder} min`;
  return `${duration} editorial estimate`;
}

export function routePathDescription(
  pathCoordinates: readonly RouteCoordinate[] | null,
): string {
  return pathCoordinates && pathCoordinates.length >= 2
    ? "The line follows an authored path; it is not directions, navigation, or an optimized route."
    : "The line is a direct geographic story connector—not directions, navigation, or an optimized route.";
}

export function routePathKind(
  pathCoordinates: readonly RouteCoordinate[] | null,
): "authored-path" | "story-connector" {
  return pathCoordinates && pathCoordinates.length >= 2
    ? "authored-path"
    : "story-connector";
}
