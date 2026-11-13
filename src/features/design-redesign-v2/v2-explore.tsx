"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useMemo, useRef, useState, useSyncExternalStore } from "react";

import type { Discovery, LensId } from "@/features/discoveries/discovery";
import type { RankedDiscovery } from "@/features/recommendations/mock-ranking";
import type { MapSurfaceStatus } from "@/features/world/mapbox-spatial-model";
import { V2CityMap } from "./v2-city-map";

import styles from "./design-redesign-v2r.module.css";
import type { Phase2TReviewPlace } from "./phase2t-review-data";
import {
  lensHref,
  V2_BASE_PATH,
  V2_CATEGORY_FILTERS,
  V2_LENSES,
  V2_TRAIT_FILTERS,
} from "./prototype-data";
import { V2CitySearching } from "./v2-city-searching";

type ExploreDiscovery = Discovery | RankedDiscovery;

function selectedFromLocation(discoveries: readonly ExploreDiscovery[]): string | null {
  const slug = new URL(window.location.href).searchParams.get("selected");
  return discoveries.find((discovery) => discovery.slug === slug)?.id ?? null;
}

function activityLabel(discovery: ExploreDiscovery): string {
  return "activityLabel" in discovery
    ? String(discovery.activityLabel)
    : discovery.category;
}

export function V2Explore({
  recommendations,
  cityPlaces,
  activeLens,
  initialSelectedId,
}: {
  recommendations: RankedDiscovery[];
  cityPlaces: Phase2TReviewPlace[];
  activeLens: LensId;
  initialSelectedId: string | null;
}) {
  const mapStageRef = useRef<HTMLDivElement>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);
  const [mapStatus, setMapStatus] = useState<MapSurfaceStatus>("loading");
  const [waysOpen, setWaysOpen] = useState(false);
  const recommendationIds = useMemo(
    () => new Set(recommendations.map((discovery) => discovery.id)),
    [recommendations],
  );
  const prominentDiscoveryIds = useMemo(
    () => recommendations.map((discovery) => discovery.id),
    [recommendations],
  );
  const mapDiscoveries = useMemo<ExploreDiscovery[]>(
    () => [
      ...recommendations,
      ...cityPlaces.filter((discovery) => !recommendationIds.has(discovery.id)),
    ],
    [cityPlaces, recommendationIds, recommendations],
  );
  const subscribeToHistory = useCallback((onChange: () => void) => {
    window.addEventListener("popstate", onChange);
    return () => window.removeEventListener("popstate", onChange);
  }, []);
  const readSelectedId = useCallback(
    () => selectedFromLocation(mapDiscoveries),
    [mapDiscoveries],
  );
  const selectedId = useSyncExternalStore(
    subscribeToHistory,
    readSelectedId,
    () => initialSelectedId,
  );
  const selected = useMemo(
    () => mapDiscoveries.find((discovery) => discovery.id === selectedId) ?? null,
    [mapDiscoveries, selectedId],
  );
  const selectedMedia = selected?.media ?? null;
  function selectDiscovery(id: string, origin?: HTMLElement) {
    const discovery = mapDiscoveries.find((item) => item.id === id);
    if (!discovery) return;
    returnFocusRef.current = origin ?? null;
    const next = new URL(window.location.href);
    next.searchParams.set("selected", discovery.slug);
    window.history.pushState({}, "", next);
    window.dispatchEvent(new PopStateEvent("popstate"));
  }

  function closePlace() {
    const next = new URL(window.location.href);
    next.searchParams.delete("selected");
    window.history.pushState({}, "", next);
    window.dispatchEvent(new PopStateEvent("popstate"));
    requestAnimationFrame(() => returnFocusRef.current?.focus());
  }

  return (
    <article
      className={styles.explorePage}
      data-map-places={mapDiscoveries.length}
      data-map-recommendations={recommendations.length}
      data-map-status={mapStatus}
      data-selected={selected ? "true" : "false"}
      data-map-pitch="52"
      data-map-bearing="-28"
    >
      <div ref={mapStageRef} className={styles.mapStage} data-testid="v2-real-map">
        <V2CityMap
          discoveries={mapDiscoveries}
          selectedId={selectedId}
          onSelect={selectDiscovery}
          onStatus={setMapStatus}
          recommendedIds={prominentDiscoveryIds}
        />
      </div>

      <V2CitySearching active={mapStatus === "loading"} discoveries={cityPlaces} />

      <p className={styles.mapPhotoLegend}>
        <span aria-hidden="true" /> Photo landmarks · exact city coordinates
      </p>

      <button
        type="button"
        className={styles.waysButton}
        onClick={(event) => {
          returnFocusRef.current = event.currentTarget;
          setWaysOpen((value) => !value);
        }}
        aria-expanded={waysOpen}
        aria-controls="explore-ways"
      >
        {waysOpen ? "Close Ways" : "Ways"} <span aria-hidden="true">↗</span>
      </button>

      <section
        id="explore-ways"
        className={styles.exploreWays}
        data-open={waysOpen ? "true" : "false"}
        aria-hidden={!waysOpen}
        inert={!waysOpen}
      >
        <header>
          <p>Ways into the city</p>
          <h2>Choose a feeling.</h2>
          <button type="button" onClick={() => setWaysOpen(false)} aria-label="Close Ways">
            ✕
          </button>
        </header>
        <nav aria-label="Explore lenses" className={styles.exploreLenses}>
          {V2_LENSES.map((item) => (
            <Link
              href={lensHref(item.id)}
              key={item.id}
              aria-current={item.id === activeLens ? "page" : undefined}
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <div className={styles.exploreCandidates}>
          <p>Places for this feeling</p>
          <ol>
            {recommendations.map((discovery) => (
              <li key={discovery.id}>
                <button
                  type="button"
                  onClick={(event) => {
                    selectDiscovery(discovery.id, event.currentTarget);
                    setWaysOpen(false);
                  }}
                >
                  <strong>{discovery.name}</strong>
                  <span>
                    {activityLabel(discovery)} · {discovery.neighborhood}
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </div>
        <details className={styles.moreWays}>
          <summary>More ways</summary>
          <div>
            <nav aria-label="Browse by interest">
              {V2_CATEGORY_FILTERS.map((category) => (
                <Link href={`${V2_BASE_PATH}/vilnius?category=${category}`} key={category}>
                  {category}
                </Link>
              ))}
            </nav>
            <nav aria-label="Browse by character">
              {V2_TRAIT_FILTERS.map((trait) => (
                <Link href={`${V2_BASE_PATH}/vilnius?trait=${trait}`} key={trait}>
                  {
                    {
                      architectural: "Architecture",
                      "art-led": "Art",
                      atmospheric: "Atmosphere",
                      experimental: "Experimental",
                      historic: "History",
                      local: "Local",
                      outdoor: "Outdoors",
                      quiet: "Quiet",
                      unexpected: "Unexpected",
                    }[trait]
                  }
                </Link>
              ))}
            </nav>
            <Link href={`${V2_BASE_PATH}/vilnius?edition=beyond-the-postcard`}>
              Beyond the Postcard ↗
            </Link>
          </div>
        </details>
      </section>

      {selected ? (
        <aside className={styles.selectedPlace} aria-labelledby="selected-place-title">
          <button type="button" onClick={closePlace} aria-label="Close selected place">
            ✕
          </button>
          <div className={styles.selectedPlaceVisual}>
            {selectedMedia ? (
              <Image
                src={selectedMedia.src}
                alt={selectedMedia.alt}
                fill
                loading="eager"
                sizes="360px"
                style={{ objectPosition: selectedMedia.objectPosition }}
              />
            ) : null}
          </div>
          <div className={styles.selectedPlaceCopy}>
            <p>
              {activityLabel(selected)} · {selected.neighborhood}
            </p>
            <h2 id="selected-place-title">{selected.name}</h2>
            <p>{selected.editorialSentence}</p>
            <Link href={`${V2_BASE_PATH}/place/${selected.slug}`}>Open place ↗</Link>
          </div>
        </aside>
      ) : null}
    </article>
  );
}
