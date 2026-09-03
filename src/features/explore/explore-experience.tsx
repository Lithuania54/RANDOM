"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { isLensId, type LensId } from "@/features/discoveries/discovery";
import { DiscoveryList } from "@/features/discoveries/discovery-list";
import { MobileDiscoveryRail } from "@/features/discoveries/mobile-discovery-rail";
import { SelectedDiscovery } from "@/features/discoveries/selected-discovery";
import { JourneyPanel } from "@/features/journeys/journey-panel";
import { type MobileSheetState } from "@/features/explore/mobile-sheet-state";
import { DiscoveryLensControl } from "@/features/recommendations/discovery-lens-control";
import { getDiscoveryLens } from "@/features/recommendations/lenses";
import { recordRecommendationEvent } from "@/features/recommendations/recommendation-events";
import type {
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
}

interface ExploreExperienceProps {
  accountDisplayName?: string | null;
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
  accountDisplayName = null,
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
  const [savedIds, setSavedIds] = useState<Set<string>>(() => new Set());
  const [visitedIds, setVisitedIds] = useState<Set<string>>(() => new Set());
  const [recenterToken, setRecenterToken] = useState(0);
  const [notice, setNotice] = useState("");
  const [locationState, setLocationState] = useState("Centred on Vilnius");
  const [locationUnavailable, setLocationUnavailable] = useState(false);
  const recordedImpressions = useRef(new Set<string>());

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
      const params = new URLSearchParams(window.location.search);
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
      const selectedSlug = params.get("selected");
      const nextSelectedId =
        candidates.find((discovery) => discovery.slug === selectedSlug)?.id ?? null;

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

  function selectDiscovery(id: string) {
    const discovery = mapDiscoveries.find((candidate) => candidate.id === id);
    if (discovery && mode === "browse") {
      void recordRecommendationEvent("discovery_opened", discovery, activeLens);
    }
    setActiveDiscoveryId(id);
    setSelectedId(id);
    setView("world");
    setSheetState("partial");
    setNotice("");
    writeUrl(activeLens, id, "world", mode, "push", "partial");
  }

  function closeSelection() {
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

  function toggleSaved(id: string) {
    setSavedIds((current) => {
      const next = new Set(current);
      if (next.has(id)) {
        next.delete(id);
        setNotice("Removed from saved.");
      } else {
        next.add(id);
        setNotice("Saved for this visit.");
      }
      return next;
    });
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
      data-ranking-source={rankingSource}
      data-personalization={personalizationStatus}
    >
      <a className="skip-link" href="#primary-explore-content">
        Skip to discoveries
      </a>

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

      <nav className="product-nav" aria-label="Product navigation">
        <Link href="/explore" aria-current="page">
          Explore
        </Link>
        <span aria-disabled="true">Saved {savedIds.size || ""}</span>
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
          nextJourneyStopId={mode === "journey" ? nextJourneyStop?.id : null}
          visitedIds={mode === "journey" ? visitedStopIds : undefined}
        />
      </div>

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
          stops={journeyStops}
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
          onSelect={selectDiscovery}
          onClose={closeList}
          journeyStops={mode === "journey" ? journeyStops : undefined}
        />
      ) : null}

      {selectedDiscovery ? (
        <SelectedDiscovery
          discovery={selectedDiscovery}
          saved={savedIds.has(selectedDiscovery.id)}
          notice={notice}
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
