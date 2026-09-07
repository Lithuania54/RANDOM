"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

import type { AuthoredRoute } from "./route-contract";
import {
  routeEstimateLabel,
  routePathDescription,
  routeStopWorldId,
  routeStopsToWorldDiscoveries,
} from "./route-contract";
import { WorldScene } from "@/features/world/world-scene";
import { PRODUCTION_EXPLORE_PRESENTATION } from "@/features/world/mapbox-spatial-model";

import styles from "./route-experience.module.css";

export function RouteExperience({
  route,
  initialStopId,
}: {
  route: AuthoredRoute;
  initialStopId?: string;
}) {
  const discoveries = useMemo(
    () => routeStopsToWorldDiscoveries(route.stops),
    [route.stops],
  );
  const journeyStopIds = useMemo(() => route.stops.map(routeStopWorldId), [route.stops]);
  const [activeStopId, setActiveStopId] = useState(
    initialStopId && journeyStopIds.includes(initialStopId)
      ? initialStopId
      : (journeyStopIds[0] ?? null),
  );
  const [locationState, setLocationState] = useState("Centred on Vilnius");
  const [listOpen, setListOpen] = useState(true);
  const activeIndex = journeyStopIds.indexOf(activeStopId ?? "");
  const nextStopId = journeyStopIds[activeIndex + 1] ?? null;

  function focusStop(id: string) {
    setActiveStopId(id);
    setListOpen(true);
  }

  return (
    <main className={styles.root} data-route-slug={route.slug}>
      <a className="skip-link" href="#route-stops">
        Skip to route stops
      </a>
      <header className={styles.header}>
        <Link href="/explore" className={styles.mark} aria-label="Vilnius discovery home">
          <i />
        </Link>
        <div>
          <p>
            {route.provenance === "editorial"
              ? "Vilnius editorial route"
              : "Private member route"}
          </p>
          <h1>{route.title}</h1>
        </div>
        <nav aria-label="Product navigation">
          <Link href="/explore">Explore</Link>
          <Link href="/account/saved">Saved</Link>
        </nav>
      </header>

      <WorldScene
        discoveries={discoveries}
        selectedId={activeStopId}
        activeDiscoveryId={activeStopId}
        activeLens="for-you"
        journeyPathCoordinates={route.pathCoordinates}
        journeyStopIds={journeyStopIds}
        nextJourneyStopId={nextStopId}
        onLocationState={setLocationState}
        onOpenList={() => setListOpen(true)}
        onSelect={focusStop}
        presentation={PRODUCTION_EXPLORE_PRESENTATION}
        recenterToken={0}
        visitedIds={[]}
      />

      <section className={styles.intro} aria-labelledby="route-summary">
        <p id="route-summary">{route.summary}</p>
        <p className={styles.attribution}>
          Curated by {route.curatorLabel ?? "an authenticated member"}
        </p>
        <dl>
          <div>
            <dt>Duration</dt>
            <dd>{routeEstimateLabel(route.expectedDurationMinutes)}</dd>
          </div>
          <div>
            <dt>Line</dt>
            <dd>{route.pathCoordinates ? "Authored path" : "Story connector"}</dd>
          </div>
          {route.expectedDistanceMeters !== null ? (
            <div>
              <dt>Distance</dt>
              <dd>
                {(route.expectedDistanceMeters / 1_000).toFixed(1)} km authored estimate
              </dd>
            </div>
          ) : null}
          {route.geometryLengthMeters !== null ? (
            <div>
              <dt>Geometry</dt>
              <dd>
                {(route.geometryLengthMeters / 1_000).toFixed(1)} km stored-line length, not
                travel distance
              </dd>
            </div>
          ) : null}
        </dl>
        {route.estimateNote ? (
          <p className={styles.disclosure}>{route.estimateNote}</p>
        ) : null}
        <p className={styles.disclosure}>{routePathDescription(route.pathCoordinates)}</p>
        <p className={styles.location} aria-live="polite">
          {locationState}
        </p>
      </section>

      <section
        id="route-stops"
        className={styles.stopsPanel}
        aria-labelledby="route-stops-title"
        data-open={listOpen}
      >
        <header>
          <div>
            <p>Ordered stops</p>
            <h2 id="route-stops-title">Follow the authored sequence</h2>
          </div>
          <button type="button" onClick={() => setListOpen((open) => !open)}>
            {listOpen ? "Hide stops" : "Show stops"}
          </button>
        </header>
        {listOpen ? (
          <ol>
            {route.stops.map((stop) => {
              const worldId = routeStopWorldId(stop);
              const isActive = worldId === activeStopId;
              return (
                <li key={stop.id} data-active={isActive || undefined}>
                  <button
                    type="button"
                    onClick={() => focusStop(worldId)}
                    aria-current={isActive ? "step" : undefined}
                  >
                    <span>{String(stop.position).padStart(2, "0")}</span>
                    <strong>{stop.place?.name ?? stop.label ?? "Geographic stop"}</strong>
                    <small>
                      {stop.place?.neighborhood ??
                        `${stop.location.latitude.toFixed(4)}, ${stop.location.longitude.toFixed(4)}`}
                    </small>
                  </button>
                  {stop.note ? <p>{stop.note}</p> : null}
                  {stop.place ? (
                    <Link href={`/discoveries/${stop.place.slug}`}>Place details</Link>
                  ) : null}
                </li>
              );
            })}
          </ol>
        ) : null}
        {nextStopId ? (
          <button
            className={styles.advance}
            type="button"
            onClick={() => focusStop(nextStopId)}
          >
            Focus next stop
          </button>
        ) : null}
      </section>
    </main>
  );
}
