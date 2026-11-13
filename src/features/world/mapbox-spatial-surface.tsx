"use client";

import { createPortal } from "react-dom";
import { useEffect, useMemo, useRef, useState } from "react";

import { Beacon, resolveBeaconState, type BeaconVariant } from "@/features/world/beacon";
import type { WorldDiscovery } from "@/features/world/world-discovery";
import {
  MapboxAdapter,
  type BeaconPortalTarget,
  type MapboxRuntime,
} from "@/features/world/mapbox-adapter";
import { MapboxFallback } from "@/features/world/mapbox-fallback";
import type {
  MapPerformanceMetrics,
  MapSurfaceStatus,
  WorldPresentation,
} from "@/features/world/mapbox-spatial-model";

interface MapboxSpatialSurfaceProps {
  accessToken: string | undefined;
  discoveries: WorldDiscovery[];
  selectedId: string | null;
  activeDiscoveryId?: string | null;
  recenterToken: number;
  presentation: WorldPresentation;
  onSelect: (id: string, origin?: HTMLElement) => void;
  onOpenList: () => void;
  onLocationState: (message: string) => void;
  showDiagnostics?: boolean;
  beaconVariant?: BeaconVariant;
  journeyStopIds?: readonly string[];
  nextJourneyStopId?: string | null;
  eventDiscoveryId?: string | null;
  journeyPathCoordinates?: readonly (readonly [number, number])[] | null;
  visitedIds?: readonly string[];
  prominentDiscoveryIds?: readonly string[];
}

const EMPTY_IDS: readonly string[] = [];

interface NetworkInformationLike {
  downlink?: number;
  effectiveType?: string;
  saveData?: boolean;
}

function runtimePresentationFor(
  presentation: WorldPresentation,
  viewportWidth: number,
  connection?: NetworkInformationLike,
): WorldPresentation {
  const constrainedMobileNetwork =
    viewportWidth <= 760 &&
    Boolean(
      connection?.saveData ||
      connection?.effectiveType === "slow-2g" ||
      connection?.effectiveType === "2g" ||
      connection?.effectiveType === "3g" ||
      (connection?.downlink !== undefined && connection.downlink < 2),
    );

  return constrainedMobileNetwork
    ? { ...presentation, quality: "low", show3d: false, terrainEnabled: false }
    : presentation;
}

const initialMetrics: MapPerformanceMetrics = {
  initializationCount: 0,
  initializationDurationMs: null,
  beaconCount: 0,
  visibleBeaconCount: 0,
  longTaskCount: 0,
  lastInteractionDurationMs: null,
  approximateHeapMb: null,
  selectedBuildingFeatures: null,
  failure: null,
};

export function MapboxSpatialSurface({
  accessToken,
  discoveries,
  selectedId,
  activeDiscoveryId = null,
  recenterToken,
  presentation,
  onSelect,
  onOpenList,
  onLocationState,
  showDiagnostics = false,
  beaconVariant = "aperture",
  journeyStopIds = EMPTY_IDS,
  nextJourneyStopId = null,
  eventDiscoveryId = null,
  journeyPathCoordinates = null,
  visitedIds = EMPTY_IDS,
  prominentDiscoveryIds,
}: MapboxSpatialSurfaceProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const adapterRef = useRef<MapboxAdapter | null>(null);
  const discoveriesRef = useRef(discoveries);
  const journeyStopIdsRef = useRef(journeyStopIds);
  const journeyPathCoordinatesRef = useRef(journeyPathCoordinates);
  const locationStateCallbackRef = useRef(onLocationState);
  const previousRecenterToken = useRef(recenterToken);
  const previousSelectedId = useRef(selectedId);
  const previousActiveDiscoveryId = useRef(activeDiscoveryId);
  const [status, setStatus] = useState<MapSurfaceStatus>(() =>
    accessToken ? "loading" : "token-missing",
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [portalTargets, setPortalTargets] = useState<BeaconPortalTarget[]>([]);
  const [metrics, setMetrics] = useState(initialMetrics);
  const [runtimeQuality, setRuntimeQuality] = useState(presentation.quality);

  useEffect(() => {
    discoveriesRef.current = discoveries;
  }, [discoveries]);

  useEffect(() => {
    journeyStopIdsRef.current = journeyStopIds;
  }, [journeyStopIds]);

  useEffect(() => {
    journeyPathCoordinatesRef.current = journeyPathCoordinates;
  }, [journeyPathCoordinates]);

  useEffect(() => {
    locationStateCallbackRef.current = onLocationState;
  }, [onLocationState]);

  useEffect(() => {
    const container = containerRef.current;
    const token = accessToken;
    if (!container) return;
    if (!token) {
      locationStateCallbackRef.current(
        "Map token missing; location has not been requested.",
      );
      return;
    }

    let cancelled = false;
    let adapter: MapboxAdapter | null = null;
    let ready = false;
    let readinessTimeout: number | null = null;

    readinessTimeout = window.setTimeout(() => {
      if (cancelled || ready) return;
      adapter?.destroy();
      adapter = null;
      adapterRef.current = null;
      setErrorMessage("Mapbox did not become ready in time.");
      setStatus("error");
      locationStateCallbackRef.current(
        "Map loading timed out; location has not been requested.",
      );
    }, 15_000);

    async function initialize(tokenValue: string) {
      try {
        const mapboxModule = await import("mapbox-gl");
        if (cancelled || !container) return;
        const runtime = mapboxModule.default as MapboxRuntime;
        const connection = (
          navigator as Navigator & { connection?: NetworkInformationLike }
        ).connection;
        const runtimePresentation = runtimePresentationFor(
          presentation,
          window.innerWidth,
          connection,
        );
        setRuntimeQuality(runtimePresentation.quality);
        const prefersReducedMotion = window.matchMedia(
          "(prefers-reduced-motion: reduce)",
        ).matches;
        adapter = new MapboxAdapter(runtime, {
          container,
          accessToken: tokenValue,
          presentation: runtimePresentation,
          prefersReducedMotion,
          onReady: () => {
            if (cancelled || !adapter) return;
            ready = true;
            if (readinessTimeout !== null) window.clearTimeout(readinessTimeout);
            setStatus("ready");
            setPortalTargets(
              adapter.syncDiscoveries(discoveriesRef.current, prominentDiscoveryIds),
            );
            adapter.syncJourney(
              journeyStopIdsRef.current.flatMap((id) => {
                const discovery = discoveriesRef.current.find((item) => item.id === id);
                return discovery ? [discovery] : [];
              }),
              journeyPathCoordinatesRef.current,
            );
          },
          onError: (message) => {
            if (cancelled) return;
            if (readinessTimeout !== null) window.clearTimeout(readinessTimeout);
            setErrorMessage(message);
            setStatus((current) => (current === "ready" ? current : "error"));
          },
          onMetrics: (nextMetrics) => {
            if (!cancelled) setMetrics(nextMetrics);
          },
          onLocationState: (message) => locationStateCallbackRef.current(message),
          onDiscoverySelect: (id) => onSelect(id),
        });
        adapterRef.current = adapter;
        if (!adapter.initialize()) {
          if (readinessTimeout !== null) window.clearTimeout(readinessTimeout);
          setStatus("webgl-unsupported");
          locationStateCallbackRef.current(
            "WebGL support is unavailable; location has not been requested.",
          );
        }
      } catch (error) {
        if (cancelled) return;
        if (readinessTimeout !== null) window.clearTimeout(readinessTimeout);
        const message = error instanceof Error ? error.message : "Mapbox failed to load.";
        setErrorMessage(message);
        setStatus("error");
      }
    }

    void initialize(token);

    return () => {
      cancelled = true;
      if (readinessTimeout !== null) window.clearTimeout(readinessTimeout);
      setPortalTargets([]);
      adapter?.destroy();
      adapterRef.current = null;
    };
    // The map is intentionally initialized only for a token/container lifetime.
    // Semantic presentation updates are handled imperatively below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessToken]);

  useEffect(() => {
    const connection = (navigator as Navigator & { connection?: NetworkInformationLike })
      .connection;
    const runtimePresentation = runtimePresentationFor(
      presentation,
      window.innerWidth,
      connection,
    );
    adapterRef.current?.applyPresentation(runtimePresentation);
  }, [presentation]);

  useEffect(() => {
    if (status !== "ready") return;
    setPortalTargets(
      adapterRef.current?.syncDiscoveries(discoveries, prominentDiscoveryIds) ?? [],
    );
  }, [discoveries, prominentDiscoveryIds, status]);

  useEffect(() => {
    if (status !== "ready") return;
    adapterRef.current?.syncJourney(
      journeyStopIds.flatMap((id) => {
        const discovery = discoveries.find((item) => item.id === id);
        return discovery ? [discovery] : [];
      }),
      journeyPathCoordinates,
    );
  }, [discoveries, journeyPathCoordinates, journeyStopIds, status]);

  useEffect(() => {
    if (status !== "ready") return;
    if (previousSelectedId.current === null && selectedId === null) return;
    previousSelectedId.current = selectedId;
    const selected = discoveries.find((discovery) => discovery.id === selectedId) ?? null;
    adapterRef.current?.frameDiscovery(selected);
  }, [discoveries, selectedId, status]);

  useEffect(() => {
    if (status !== "ready") return;
    if (selectedId || previousActiveDiscoveryId.current === activeDiscoveryId) {
      previousActiveDiscoveryId.current = activeDiscoveryId;
      return;
    }
    previousActiveDiscoveryId.current = activeDiscoveryId;
    const active =
      discoveries.find((discovery) => discovery.id === activeDiscoveryId) ?? null;
    adapterRef.current?.framePreview(active);
  }, [activeDiscoveryId, discoveries, selectedId, status]);

  useEffect(() => {
    if (previousRecenterToken.current === recenterToken) return;
    previousRecenterToken.current = recenterToken;
    adapterRef.current?.requestUserLocation();
  }, [recenterToken]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || status !== "ready" || !("ResizeObserver" in window)) return;
    const observer = new ResizeObserver(() => adapterRef.current?.resize());
    observer.observe(container);
    return () => observer.disconnect();
  }, [status]);

  const fallbackStatus = status === "ready" ? null : status;
  const journeyIds = useMemo(() => new Set(journeyStopIds), [journeyStopIds]);
  const visitedIdSet = useMemo(() => new Set(visitedIds), [visitedIds]);

  return (
    <div
      className="mapbox-spatial-surface"
      data-map-status={status}
      data-treatment={presentation.treatment}
      data-quality={runtimeQuality}
      data-world-scale={presentation.worldScale}
      data-terrain={presentation.terrainEnabled ? "on" : "off"}
      data-journey={journeyStopIds.length >= 2 ? "visible" : "hidden"}
      data-map-initializations={metrics.initializationCount}
      data-map-ready-ms={
        metrics.initializationDurationMs === null
          ? "pending"
          : Math.round(metrics.initializationDurationMs)
      }
      data-map-beacons={metrics.beaconCount}
      data-map-visible-beacons={metrics.visibleBeaconCount}
      data-map-long-tasks={metrics.longTaskCount}
      data-map-last-move-ms={
        metrics.lastInteractionDurationMs === null
          ? "pending"
          : Math.round(metrics.lastInteractionDurationMs)
      }
      data-map-selected-building={
        metrics.selectedBuildingFeatures === null
          ? "pending"
          : metrics.selectedBuildingFeatures
      }
    >
      <div
        ref={containerRef}
        className="mapbox-spatial-surface__canvas"
        role="region"
        aria-label="Interactive geographic discovery view of Vilnius"
      />

      {fallbackStatus ? (
        <MapboxFallback status={fallbackStatus} onOpenList={onOpenList} />
      ) : null}

      {portalTargets.map((target) => {
        const discovery = discoveries.find((item) => item.id === target.id);
        if (!discovery) return null;
        const state = resolveBeaconState(
          discovery,
          selectedId,
          presentation.lens === "tonight",
          {
            eventDiscoveryId,
            activeDiscoveryId,
            journeyStopIds: journeyIds,
            nextJourneyStopId,
            visitedIds: visitedIdSet,
          },
        );
        const sequenceIndex = journeyStopIds.indexOf(discovery.id);
        return createPortal(
          <Beacon
            discovery={discovery}
            state={state}
            variant={beaconVariant}
            sequence={sequenceIndex >= 0 ? sequenceIndex + 1 : undefined}
            onSelect={onSelect}
          />,
          target.element,
          discovery.id,
        );
      })}

      <div className="mapbox-spatial-surface__atmosphere" aria-hidden="true" />

      {showDiagnostics ? (
        <details className="mapbox-metrics">
          <summary>MAP METRICS</summary>
          <dl>
            <div>
              <dt>INIT</dt>
              <dd>{metrics.initializationCount}</dd>
            </div>
            <div>
              <dt>READY</dt>
              <dd>
                {metrics.initializationDurationMs === null
                  ? "—"
                  : `${Math.round(metrics.initializationDurationMs)}ms`}
              </dd>
            </div>
            <div>
              <dt>BEACONS</dt>
              <dd>{metrics.beaconCount}</dd>
            </div>
            <div>
              <dt>VISIBLE</dt>
              <dd>{metrics.visibleBeaconCount}</dd>
            </div>
            <div>
              <dt>LONG TASKS</dt>
              <dd>{metrics.longTaskCount}</dd>
            </div>
            <div>
              <dt>MOVE</dt>
              <dd>
                {metrics.lastInteractionDurationMs === null
                  ? "—"
                  : `${Math.round(metrics.lastInteractionDurationMs)}ms`}
              </dd>
            </div>
            <div>
              <dt>HEAP</dt>
              <dd>
                {metrics.approximateHeapMb === null
                  ? "N/A"
                  : `${metrics.approximateHeapMb}MB`}
              </dd>
            </div>
            <div>
              <dt>BUILDING</dt>
              <dd>
                {metrics.selectedBuildingFeatures === null
                  ? "—"
                  : metrics.selectedBuildingFeatures}
              </dd>
            </div>
          </dl>
          {errorMessage ? <p>LAST FAILURE · {errorMessage}</p> : null}
        </details>
      ) : null}
    </div>
  );
}
