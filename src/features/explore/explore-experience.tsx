"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { isLensId, type LensId } from "@/features/discoveries/discovery";
import { DiscoveryList } from "@/features/discoveries/discovery-list";
import { MobileDiscoveryRail } from "@/features/discoveries/mobile-discovery-rail";
import { SelectedDiscovery } from "@/features/discoveries/selected-discovery";
import type { SavedSnapshot } from "@/features/saved-places/saved-contract";
import { useSavedPlaces } from "@/features/saved-places/use-saved-places";
import { JourneyPanel } from "@/features/journeys/journey-panel";
import { type MobileSheetState } from "@/features/explore/mobile-sheet-state";
import { DiscoveryLensControl } from "@/features/recommendations/discovery-lens-control";
import { getDiscoveryLens } from "@/features/recommendations/lenses";
import { recordRecommendationEvent } from "@/features/recommendations/recommendation-events";
import type {
  ExploreRankingBundle,
  PersonalizationStatus,
  RankedDiscoveryView,
  RankingSource,
} from "@/features/recommendations/ranking-contract";
import { WorldScene } from "@/features/world/world-scene";
import {
  PRODUCTION_EXPLORE_PRESENTATION,
  type MapLightPreset,
} from "@/features/world/mapbox-spatial-model";

import styles from "./explore-experience.module.css";

export type ExploreMode = "browse" | "journey";

interface ExploreHistoryState {
  sheetState?: MobileSheetState;
  detailOrigin?: string;
}

interface ExploreExperienceProps {
  initialSaved?: SavedSnapshot;
  saveReady?: boolean;
  accountDisplayName?: string | null;
  journey?: ExploreRankingBundle["journey"];
  journeyStops: RankedDiscoveryView[];
  initialLens: LensId;
  initialSelectedId: string | null;
  initialView: "world" | "list";
  initialMode?: ExploreMode;
  initialLightPreset?: MapLightPreset;
  personalizationStatus: PersonalizationStatus;
  rankedByLens: Record<LensId, RankedDiscoveryView[]>;
  rankingSource: RankingSource;
  rankVersion: string;
}

function uniqueDiscoveries(discoveries: readonly RankedDiscoveryView[]) {
  return [...new Map(discoveries.map((discovery) => [discovery.id, discovery])).values()];
}

function rankedCandidates(
  rankedByLens: Record<LensId, RankedDiscoveryView[]>,
  journeyStops: readonly RankedDiscoveryView[],
  lensId: LensId,
  mode: ExploreMode,
  selectedId: string | null,
): RankedDiscoveryView[] {
  const browse = rankedByLens[lensId];
  const ordered =
    mode === "journey" ? uniqueDiscoveries([...journeyStops, ...browse]) : browse;
  const selected = uniqueDiscoveries([
    ...Object.values(rankedByLens).flat(),
    ...journeyStops,
  ]).find((discovery) => discovery.id === selectedId);
  if (!selected || ordered.some((discovery) => discovery.id === selected.id))
    return ordered;
  return [...ordered.slice(0, Math.max(0, ordered.length - 1)), selected];
}

export function ExploreExperience({
  initialSaved = { ids: [], status: "anonymous", readMs: 0, ownerKey: null },
  saveReady = false,
  accountDisplayName = null,
  journey = {
    expectedDurationMinutes: 210,
    pathKind: "story-connector" as const,
    pathCoordinates: null,
    slug: "four-versions-of-vilnius",
    summary:
      "A former prison, a contemporary museum, a riverside art incubator, and a garden ending.",
    title: "Four versions of Vilnius",
  },
  journeyStops,
  initialLens,
  initialSelectedId,
  initialView,
  initialMode = "browse",
  initialLightPreset = "day",
  personalizationStatus,
  rankedByLens,
  rankingSource,
  rankVersion,
}: ExploreExperienceProps) {
  const [activeLens, setActiveLens] = useState(initialLens);
  const [selectedId, setSelectedId] = useState<string | null>(initialSelectedId);
  const [view, setView] = useState<"world" | "list">(initialView);
  const [mode, setMode] = useState<ExploreMode>(initialMode);
  const lightPreset = initialLightPreset;
  const [activeDiscoveryId, setActiveDiscoveryId] = useState<string | null>(() => {
    const candidates = rankedCandidates(
      rankedByLens,
      journeyStops,
      initialLens,
      initialMode,
      initialSelectedId,
    );
    return initialSelectedId ?? candidates[0]?.id ?? null;
  });
  const [sheetState, setSheetState] = useState<MobileSheetState>("partial");
  const savedPlaces = useSavedPlaces(initialSaved, Boolean(accountDisplayName));
  const [durableDetail, setDurableDetail] = useState(false);
  const [visitedIds, setVisitedIds] = useState<Set<string>>(() => new Set());
  const [recenterToken, setRecenterToken] = useState(0);
  const [notice, setNotice] = useState(
    saveReady ? "You’re back at your place. Select Save to keep it in your account." : "",
  );
  const [locationState, setLocationState] = useState("Centred on Vilnius");
  const [locationUnavailable, setLocationUnavailable] = useState(false);
  const recordedImpressions = useRef(new Set<string>());
  const selectionOriginRef = useRef<{
    discoveryId: string;
    element: HTMLElement;
    triggerKind: string | null;
  } | null>(null);
  const previousSelectedIdRef = useRef<string | null>(initialSelectedId);
  const [focusSelectedHeading, setFocusSelectedHeading] = useState(false);

  const mapDiscoveries = useMemo(
    () => rankedCandidates(rankedByLens, journeyStops, activeLens, mode, selectedId),
    [activeLens, journeyStops, mode, rankedByLens, selectedId],
  );
  const journeyStopIds = useMemo(
    () => journeyStops.map((discovery) => discovery.id),
    [journeyStops],
  );
  const visitedStopIds = useMemo(() => [...visitedIds], [visitedIds]);
  const presentation = useMemo(
    () => ({
      ...PRODUCTION_EXPLORE_PRESENTATION,
      lens: activeLens,
      lightPreset,
    }),
    [activeLens, lightPreset],
  );
  const selectedDiscovery =
    mapDiscoveries.find((discovery) => discovery.id === selectedId) ?? null;
  const visibleActiveDiscoveryId =
    mapDiscoveries.find((discovery) => discovery.id === activeDiscoveryId)?.id ??
    selectedDiscovery?.id ??
    mapDiscoveries[0]?.id ??
    null;
  const activeLensDefinition = getDiscoveryLens(activeLens);
  const nextJourneyStop =
    journeyStops.find((discovery) => !visitedIds.has(discovery.id)) ?? null;
  const selectedJourneyIndex = journeyStops.findIndex(
    (discovery) => discovery.id === selectedDiscovery?.id,
  );
  const onwardDiscovery =
    selectedJourneyIndex >= 0
      ? (journeyStops[selectedJourneyIndex + 1] ?? null)
      : nextJourneyStop;

  const writeUrl = useCallback(
    (
      nextLens: LensId,
      nextSelectedId: string | null,
      nextView: "world" | "list",
      nextMode: ExploreMode,
      historyMode: "push" | "replace",
      nextSheetState: MobileSheetState,
    ) => {
      const params = new URLSearchParams();
      if (nextLens !== "for-you") params.set("lens", nextLens);
      const selected = uniqueDiscoveries([
        ...Object.values(rankedByLens).flat(),
        ...journeyStops,
      ]).find((discovery) => discovery.id === nextSelectedId);
      if (selected) params.set("selected", selected.slug);
      if (nextView === "list") params.set("view", "list");
      if (nextMode === "journey") params.set("mode", "journey");
      if (lightPreset !== "day") params.set("light", lightPreset);
      const href = params.size ? `/explore?${params}` : "/explore";
      setDurableDetail(false);
      const historyState: ExploreHistoryState = nextSelectedId
        ? { sheetState: nextSheetState }
        : {};

      if (historyMode === "push") {
        window.history.pushState(historyState, "", href);
      } else {
        window.history.replaceState(historyState, "", href);
      }
    },
    [journeyStops, lightPreset, rankedByLens],
  );

  const applyUrlState = useCallback(
    (historyState: ExploreHistoryState | null) => {
      const isDetail = window.location.pathname.startsWith("/discoveries/");
      const origin = new URL(
        historyState?.detailOrigin ?? window.location.href,
        window.location.origin,
      );
      const params = new URLSearchParams(isDetail ? origin.search : window.location.search);
      const lensParam = params.get("lens") ?? undefined;
      const nextLens: LensId = isLensId(lensParam) ? lensParam : "for-you";
      const nextMode: ExploreMode = params.get("mode") === "journey" ? "journey" : "browse";
      const nextView = params.get("view") === "list" ? "list" : "world";
      const candidates = rankedCandidates(
        rankedByLens,
        journeyStops,
        nextLens,
        nextMode,
        null,
      );
      const selectedSlug = isDetail
        ? window.location.pathname.split("/")[2]
        : params.get("selected");
      const nextSelectedId =
        uniqueDiscoveries([...Object.values(rankedByLens).flat(), ...journeyStops]).find(
          (discovery) => discovery.slug === selectedSlug,
        )?.id ?? null;

      setDurableDetail(isDetail);
      setActiveLens(nextLens);
      setMode(nextMode);
      setView(nextView);
      setSelectedId(nextSelectedId);
      setActiveDiscoveryId(nextSelectedId ?? candidates[0]?.id ?? null);
      setSheetState(nextSelectedId ? (historyState?.sheetState ?? "partial") : "partial");
      setNotice("");
    },
    [journeyStops, rankedByLens],
  );

  useEffect(() => {
    function handlePopState(event: PopStateEvent) {
      applyUrlState(event.state as ExploreHistoryState | null);
    }

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [applyUrlState]);

  useEffect(() => {
    if (mode !== "browse") return;
    for (const discovery of mapDiscoveries) {
      const key = `${discovery.rankVersion}:${activeLens}:${discovery.id}`;
      if (recordedImpressions.current.has(key)) continue;
      recordedImpressions.current.add(key);
      void recordRecommendationEvent("discovery_impression", discovery, activeLens);
    }
  }, [activeLens, mapDiscoveries, mode]);

  useEffect(() => {
    if (previousSelectedIdRef.current && !selectedId) {
      setFocusSelectedHeading(false);
      const origin = selectionOriginRef.current;
      selectionOriginRef.current = null;
      requestAnimationFrame(() => {
        // WebKit applies its own history-focus restoration after the first paint.
        // Wait one additional frame so the initiating control wins consistently.
        requestAnimationFrame(() => {
          if (!origin) return;
          if (origin.element.isConnected) {
            origin.element.focus();
            return;
          }
          const replacement = Array.from(
            document.querySelectorAll<HTMLElement>("[data-discovery-trigger]"),
          ).find(
            (element) =>
              element.dataset.discoveryId === origin.discoveryId &&
              element.dataset.discoveryTrigger === origin.triggerKind,
          );
          replacement?.focus();
        });
      });
    }
    previousSelectedIdRef.current = selectedId;
  }, [selectedId]);

  function changeLens(nextLens: LensId) {
    const nextCandidates = rankedCandidates(
      rankedByLens,
      journeyStops,
      nextLens,
      mode,
      selectedId,
    );
    const selectionStillVisible = nextCandidates.some(
      (discovery) => discovery.id === selectedId,
    );
    const nextSelectedId = selectedId && !selectionStillVisible ? null : selectedId;
    setActiveLens(nextLens);
    setSelectedId(nextSelectedId);
    setActiveDiscoveryId(nextSelectedId ?? nextCandidates[0]?.id ?? null);
    setSheetState("partial");
    setNotice("");
    writeUrl(nextLens, nextSelectedId, view, mode, "replace", "partial");
  }

  function selectDiscovery(id: string, originElement?: HTMLElement) {
    const discovery = mapDiscoveries.find((candidate) => candidate.id === id);
    if (discovery && mode === "browse") {
      void recordRecommendationEvent("discovery_opened", discovery, activeLens);
    }
    const activeElement =
      originElement ??
      (document.activeElement instanceof HTMLElement ? document.activeElement : null);
    if (!selectedId && activeElement) {
      selectionOriginRef.current = {
        discoveryId: id,
        element: activeElement,
        triggerKind: activeElement.dataset.discoveryTrigger ?? null,
      };
      setFocusSelectedHeading(true);
    }
    setActiveDiscoveryId(id);
    setSelectedId(id);
    setView("world");
    setSheetState("partial");
    setNotice("");
    writeUrl(activeLens, id, "world", mode, "push", "partial");
  }

  function closeSelection() {
    if (durableDetail) {
      window.history.back();
      return;
    }
    if (sheetState === "full") {
      changeSheetState("partial");
      return;
    }
    setSelectedId(null);
    setSheetState("partial");
    setNotice("");
    writeUrl(activeLens, null, "world", mode, "replace", "partial");
  }

  function openList() {
    setView("list");
    writeUrl(activeLens, selectedId, "list", mode, "replace", sheetState);
  }

  function closeList() {
    setView("world");
    writeUrl(activeLens, selectedId, "world", mode, "replace", sheetState);
  }

  function enterJourney() {
    setMode("journey");
    setSelectedId(null);
    setActiveDiscoveryId(journeyStops[0]?.id ?? null);
    setView("world");
    setSheetState("partial");
    setNotice("");
    writeUrl(activeLens, null, "world", "journey", "push", "partial");
  }

  function exitJourney() {
    setMode("browse");
    setSelectedId(null);
    setActiveDiscoveryId(
      rankedCandidates(rankedByLens, journeyStops, activeLens, "browse", null)[0]?.id ??
        null,
    );
    setView("world");
    setSheetState("partial");
    setNotice("");
    writeUrl(activeLens, null, "world", "browse", "replace", "partial");
  }

  function previewDiscovery(id: string) {
    setActiveDiscoveryId(id);
    setNotice("");
  }

  function moveRecommendation(direction: -1 | 1) {
    if (!mapDiscoveries.length) return;
    const currentIndex = Math.max(
      0,
      mapDiscoveries.findIndex((discovery) => discovery.id === visibleActiveDiscoveryId),
    );
    const nextIndex =
      (currentIndex + direction + mapDiscoveries.length) % mapDiscoveries.length;
    previewDiscovery(mapDiscoveries[nextIndex].id);
  }

  function moveSelection(direction: -1 | 1) {
    if (!selectedDiscovery) return;
    const currentIndex = mapDiscoveries.findIndex(
      (discovery) => discovery.id === selectedDiscovery.id,
    );
    const nextIndex =
      (currentIndex + direction + mapDiscoveries.length) % mapDiscoveries.length;
    selectDiscovery(mapDiscoveries[nextIndex].id);
  }

  function openDurableDetail() {
    if (!selectedDiscovery || durableDetail) return;
    const detailOrigin = `${window.location.pathname}${window.location.search}`;
    window.history.pushState(
      { sheetState: "full", detailOrigin },
      "",
      `/discoveries/${selectedDiscovery.slug}`,
    );
    setDurableDetail(true);
    setSheetState("full");
  }

  function toggleSaved(id: string) {
    setNotice("");
    void savedPlaces.toggle(id, `${window.location.pathname}${window.location.search}`);
  }

  function toggleFound(id: string) {
    setVisitedIds((current) => {
      const next = new Set(current);
      if (next.has(id)) {
        next.delete(id);
        setNotice("Removed the found mark.");
      } else {
        next.add(id);
        setNotice("Marked as found for this visit.");
      }
      return next;
    });
  }

  function changeSheetState(nextState: MobileSheetState) {
    if (!selectedId) return;
    setSheetState(nextState);
    if (durableDetail) {
      window.history.replaceState({ ...window.history.state, sheetState: nextState }, "");
      return;
    }
    writeUrl(
      activeLens,
      selectedId,
      view,
      mode,
      nextState === "full" ? "push" : "replace",
      nextState,
    );
  }

  function handleLocationState(message: string) {
    setLocationState(message);
    if (/denied|unavailable|token missing/i.test(message)) {
      setLocationUnavailable(true);
    }
  }

  function requestLocation() {
    if (locationUnavailable) {
      setLocationState("Location remains unavailable; showing Vilnius.");
      return;
    }
    setRecenterToken((current) => current + 1);
  }

  function handleJourneyAction() {
    if (mode === "browse") {
      setMode("journey");
      const firstStopId = journeyStops[0]?.id ?? null;
      setSelectedId(firstStopId);
      setActiveDiscoveryId(firstStopId);
      setSheetState("partial");
      writeUrl(activeLens, firstStopId, "world", "journey", "push", "partial");
      return;
    }

    if (onwardDiscovery) {
      selectDiscovery(onwardDiscovery.id);
    } else {
      closeSelection();
    }
  }

  return (
    <main
      className={`${styles.root} explore-experience`}
      data-view={view}
      data-selected={Boolean(selectedId)}
      data-lens={activeLens}
      data-mode={mode}
      data-light={lightPreset}
      data-production-candidates={mapDiscoveries.length}
      data-sheet-state={selectedId ? sheetState : "none"}
      data-active-discovery={visibleActiveDiscoveryId ?? "none"}
      data-rank-version={rankVersion}
      data-durable-detail={durableDetail}
      data-saved-read-ms={initialSaved.readMs}
      data-ranking-source={rankingSource}
      data-personalization={personalizationStatus}
    >
      <a className="skip-link" href="#primary-explore-content">
        Skip to discoveries
      </a>
      <p className={styles.saveStatus} role="status">
        {selectedDiscovery && sheetState === "peek"
          ? savedPlaces.control(selectedDiscovery.id).message
          : ""}
      </p>

      <header className="product-identity">
        <Link
          href="/explore"
          className="product-identity__mark"
          aria-label="Vilnius discovery home"
        >
          <i />
        </Link>
        <div>
          <strong>Near / Elsewhere</strong>
          <span>{mode === "journey" ? "Vilnius journey" : "Vilnius field guide"}</span>
        </div>
      </header>

      {!selectedDiscovery ? (
        <nav className="product-nav" aria-label="Product navigation">
          <Link href="/explore" aria-current="page">
            Explore
          </Link>
          <Link href="/account/saved">Saved</Link>
          <Link
            className="product-nav__account"
            href={accountDisplayName ? "/account" : "/sign-in?returnTo=%2Fexplore"}
            aria-label={
              accountDisplayName ? `Open account for ${accountDisplayName}` : "Sign in"
            }
          >
            {accountDisplayName ?? "Sign in"}
          </Link>
        </nav>
      ) : null}

      <div id="primary-explore-content">
        <WorldScene
          discoveries={mapDiscoveries}
          selectedId={selectedId}
          activeDiscoveryId={visibleActiveDiscoveryId}
          activeLens={activeLens}
          recenterToken={recenterToken}
          onSelect={selectDiscovery}
          onOpenList={openList}
          onLocationState={handleLocationState}
          presentation={presentation}
          beaconVariant="route-stop"
          journeyStopIds={mode === "journey" ? journeyStopIds : undefined}
          journeyPathCoordinates={mode === "journey" ? journey.pathCoordinates : null}
          nextJourneyStopId={mode === "journey" ? nextJourneyStop?.id : null}
          visitedIds={mode === "journey" ? visitedStopIds : undefined}
        />
      </div>

      {mode === "browse" && !selectedDiscovery ? (
        <>
          <DiscoveryLensControl activeLens={activeLens} onChange={changeLens} />
          <section className="location-context" aria-label="Map location">
            <strong>Vilnius, Lithuania</strong>
            <span id="location-status" aria-live="polite">
              {locationState}
            </span>
            <button
              type="button"
              onClick={requestLocation}
              disabled={locationUnavailable}
              aria-describedby={locationUnavailable ? "location-status" : undefined}
            >
              <i aria-hidden="true" /> Locate me
            </button>
          </section>
          <p className="lens-reading" aria-live="polite">
            {mapDiscoveries.length} places · {activeLensDefinition.label}
          </p>
        </>
      ) : null}

      {mode === "browse" && view === "world" && !selectedDiscovery ? (
        <section className={styles.browsePrompt} aria-label="Create a journey">
          <p>See the city as a thread</p>
          <button type="button" onClick={enterJourney}>
            Make me a journey <span aria-hidden="true">→</span>
          </button>
          <button type="button" className={styles.listButton} onClick={openList}>
            List view
          </button>
        </section>
      ) : null}

      {mode === "journey" && view === "world" && !selectedDiscovery ? (
        <JourneyPanel
          expectedDurationMinutes={journey.expectedDurationMinutes}
          pathCoordinates={journey.pathCoordinates}
          stops={journeyStops}
          summary={journey.summary}
          title={journey.title}
          selectedId={selectedId}
          visitedIds={visitedIds}
          nextStopId={nextJourneyStop?.id ?? null}
          onSelect={selectDiscovery}
          onExit={exitJourney}
          onOpenList={openList}
        />
      ) : null}

      {view === "list" ? (
        <DiscoveryList
          discoveries={mapDiscoveries}
          selectedId={selectedId}
          savedIds={savedPlaces.ids}
          onSelect={selectDiscovery}
          onClose={closeList}
          journeyStops={mode === "journey" ? journeyStops : undefined}
        />
      ) : null}

      {selectedDiscovery ? (
        <SelectedDiscovery
          discovery={selectedDiscovery}
          focusHeading={focusSelectedHeading}
          saved={savedPlaces.ids.has(selectedDiscovery.id)}
          saveControl={savedPlaces.control(selectedDiscovery.id)}
          notice={savedPlaces.control(selectedDiscovery.id).message || notice}
          onOpenDetail={openDurableDetail}
          durableDetail={durableDetail}
          actionLabel={
            mode === "journey" && visitedIds.has(selectedDiscovery.id)
              ? "Continue to next stop"
              : mode === "journey"
                ? "Next stop"
                : "Enter journey"
          }
          sheetState={sheetState}
          journeyContext={
            mode === "journey" && selectedJourneyIndex >= 0
              ? {
                  position: selectedJourneyIndex + 1,
                  total: journeyStops.length,
                  nextDiscovery: onwardDiscovery,
                  found: visitedIds.has(selectedDiscovery.id),
                }
              : undefined
          }
          onClose={closeSelection}
          onSheetStateChange={changeSheetState}
          onSave={() => toggleSaved(selectedDiscovery.id)}
          onRoute={handleJourneyAction}
          onFound={
            mode === "journey" && selectedJourneyIndex >= 0
              ? () => toggleFound(selectedDiscovery.id)
              : undefined
          }
          onPrevious={() => moveSelection(-1)}
          onNext={() => moveSelection(1)}
        />
      ) : mode === "browse" && mapDiscoveries.length ? (
        <MobileDiscoveryRail
          discoveries={mapDiscoveries}
          savedIds={savedPlaces.ids}
          activeDiscoveryId={visibleActiveDiscoveryId}
          onActiveChange={previewDiscovery}
          onOpen={selectDiscovery}
          onPrevious={() => moveRecommendation(-1)}
          onNext={() => moveRecommendation(1)}
        />
      ) : null}
    </main>
  );
}
