import type {
  ErrorEvent,
  GeoJSONSource,
  LngLatLike,
  Map as MapboxMap,
  MapLayerMouseEvent,
  MapOptions,
  Marker as MapboxMarker,
  MarkerOptions,
  TargetFeature,
} from "mapbox-gl";

import type { WorldDiscovery } from "@/features/world/world-discovery";
import {
  beaconDisclosureForZoom,
  cameraDuration,
  getSelectedWorldCamera,
  getSelectionPadding,
  resolveResponsiveWorldCamera,
  toMapboxCoordinates,
  WORLD_TREATMENTS,
  type MapPerformanceMetrics,
  type WorldPresentation,
} from "@/features/world/mapbox-spatial-model";

const BEACON_SOURCE_ID = "stage3-beacon-candidates";
const BEACON_LAYER_ID = "stage3-beacon-echoes";
const BEACON_HIT_LAYER_ID = "stage3-beacon-context-hit-area";
const TERRAIN_SOURCE_ID = "stage3-vilnius-terrain";
const JOURNEY_SOURCE_ID = "stage3-playful-journey";
const JOURNEY_CASING_LAYER_ID = "stage3-playful-journey-casing";
const JOURNEY_LINE_LAYER_ID = "stage3-playful-journey-line";

let initializationCount = 0;

export interface MapboxRuntime {
  Map: new (options: MapOptions) => MapboxMap;
  Marker: new (options?: MarkerOptions) => MapboxMarker;
  accessToken: string;
  supported(options?: { failIfMajorPerformanceCaveat?: boolean }): boolean;
}

interface MapboxAdapterCallbacks {
  onReady: () => void;
  onError: (message: string) => void;
  onMetrics: (metrics: MapPerformanceMetrics) => void;
  onLocationState: (message: string) => void;
  onDiscoverySelect?: (id: string) => void;
}

interface MapboxAdapterOptions extends MapboxAdapterCallbacks {
  container: HTMLElement;
  accessToken: string;
  presentation: WorldPresentation;
  prefersReducedMotion: boolean;
}

export interface BeaconPortalTarget {
  id: string;
  element: HTMLElement;
}

interface PerformanceWithMemory extends Performance {
  memory?: { usedJSHeapSize: number };
}

function newMetrics(): MapPerformanceMetrics {
  return {
    initializationCount,
    initializationDurationMs: null,
    beaconCount: 0,
    visibleBeaconCount: 0,
    longTaskCount: 0,
    lastInteractionDurationMs: null,
    approximateHeapMb: null,
    selectedBuildingFeatures: null,
    failure: null,
  };
}

function basemapConfiguration(presentation: WorldPresentation): Record<string, unknown> {
  const treatment = WORLD_TREATMENTS[presentation.treatment];
  const supportsRich3d = presentation.quality !== "low" && presentation.show3d;
  const supportsDetailed3d = presentation.quality === "high" && presentation.show3d;
  const isPocketWorld = presentation.worldScale !== "city";

  return {
    theme: treatment.theme,
    ...treatment.colors,
    lightPreset: presentation.lightPreset,
    showPlaceLabels: treatment.labelDensity === "balanced",
    showRoadLabels: treatment.labelDensity === "balanced",
    showPointOfInterestLabels: false,
    showTransitLabels: false,
    showAdminBoundaries: false,
    showLandmarkIcons: false,
    showLandmarkIconLabels: false,
    showIndoor: false,
    showPedestrianRoads: presentation.quality !== "low" && isPocketWorld,
    show3dObjects: supportsRich3d,
    show3dBuildings: supportsRich3d,
    show3dLandmarks: supportsDetailed3d && isPocketWorld,
    show3dTrees: supportsDetailed3d && isPocketWorld,
    show3dFacades: supportsDetailed3d && presentation.worldScale === "local",
  };
}

function fogForPresentation(presentation: WorldPresentation) {
  const treatment = WORLD_TREATMENTS[presentation.treatment];
  const isNight = presentation.lightPreset === "night";
  const lowQuality = presentation.quality === "low";
  const isRealistic = presentation.treatment === "realistic";
  const localWorld = presentation.worldScale === "local";

  if (treatment.atmosphere === "bright-pocket") {
    return {
      color: isNight ? "#3D4050" : "#D6E0DC",
      "high-color": isNight ? "#242738" : "#F3E5D4",
      "horizon-blend": lowQuality ? 0.025 : 0.1,
      "space-color": isNight ? "#191C28" : "#CFDEE1",
      "star-intensity": isNight && !lowQuality ? 0.012 : 0,
      range: [0.72, 5.1] as [number, number],
    };
  }

  if (treatment.atmosphere === "printed-pocket") {
    return {
      color: isNight ? "#414046" : "#D9D6CE",
      "high-color": isNight ? "#292832" : "#EEE4D7",
      "horizon-blend": lowQuality ? 0.025 : 0.12,
      "space-color": isNight ? "#1C1C24" : "#D1D2CF",
      "star-intensity": isNight && !lowQuality ? 0.01 : 0,
      range: [0.68, 5.1] as [number, number],
    };
  }

  if (treatment.atmosphere === "street-pocket") {
    return {
      color: isNight ? "#423944" : "#E4DDD4",
      "high-color": isNight ? "#28212D" : "#F3E4DA",
      "horizon-blend": lowQuality ? 0.025 : 0.13,
      "space-color": isNight ? "#1E1722" : "#DDD6D7",
      "star-intensity": isNight && !lowQuality ? 0.014 : 0,
      range: [0.64, 4.9] as [number, number],
    };
  }

  return {
    color: isNight ? "#363a38" : isRealistic ? "#c1c8c3" : "#dedbd3",
    "high-color": isNight ? "#1c201f" : "#efede6",
    "horizon-blend": lowQuality ? 0.02 : localWorld ? 0.1 : isRealistic ? 0.1 : 0.06,
    "space-color": isNight ? "#191c1b" : "#d8d7d1",
    "star-intensity": isNight && !lowQuality ? 0.018 : 0,
    range: (localWorld
      ? [0.7, 5.5]
      : treatment.labelDensity === "quiet"
        ? [0.8, 8]
        : [0.8, 6]) as [number, number],
  };
}

function journeyFeatureCollection(
  stops: readonly WorldDiscovery[],
  authoredPathCoordinates?: readonly (readonly [number, number])[] | null,
): Parameters<GeoJSONSource["setData"]>[0] {
  const hasAuthoredPath = Boolean(
    authoredPathCoordinates && authoredPathCoordinates.length >= 2,
  );
  return {
    type: "FeatureCollection",
    features: [
      {
        type: "Feature",
        id: "playful-journey-line",
        properties: {
          kind: hasAuthoredPath ? "authored-path" : "authored-connector",
          navigation: false,
        },
        geometry: {
          type: "LineString",
          coordinates: hasAuthoredPath
            ? authoredPathCoordinates
            : stops.map((stop) => toMapboxCoordinates(stop.location)),
        },
      },
    ],
  };
}

function discoveryFeatureCollection(
  discoveries: readonly WorldDiscovery[],
): Parameters<GeoJSONSource["setData"]>[0] {
  return {
    type: "FeatureCollection",
    features: discoveries.map((discovery, index) => ({
      type: "Feature",
      id: discovery.id,
      properties: {
        id: discovery.id,
        rank: discovery.rank ?? index + 1,
        relevance:
          discovery.qualitativeMatch === "strong"
            ? 0.86
            : discovery.qualitativeMatch === "worth-a-look"
              ? 0.7
              : 0.55,
      },
      geometry: {
        type: "Point",
        coordinates: toMapboxCoordinates(discovery.location),
      },
    })),
  };
}

export class MapboxAdapter {
  private readonly runtime: MapboxRuntime;
  private readonly callbacks: MapboxAdapterCallbacks;
  private readonly prefersReducedMotion: boolean;
  private readonly container: HTMLElement;
  private map: MapboxMap | null = null;
  private presentation: WorldPresentation;
  private metrics = newMetrics();
  private markerRecords = new Map<string, { marker: MapboxMarker; element: HTMLElement }>();
  private locationMarker: MapboxMarker | null = null;
  private longTaskObserver: PerformanceObserver | null = null;
  private initStartedAt = 0;
  private movementStartedAt: number | null = null;
  private pendingBuildingSelection: WorldDiscovery | null = null;
  private selectedBuildingFeatures: TargetFeature[] = [];
  private selectedContextId: string | null = null;
  private contextInteractionBound = false;
  private ready = false;

  constructor(runtime: MapboxRuntime, options: MapboxAdapterOptions) {
    this.runtime = runtime;
    this.container = options.container;
    this.presentation = options.presentation;
    this.prefersReducedMotion = options.prefersReducedMotion;
    this.callbacks = {
      onReady: options.onReady,
      onError: options.onError,
      onMetrics: options.onMetrics,
      onLocationState: options.onLocationState,
      onDiscoverySelect: options.onDiscoverySelect,
    };
    this.runtime.accessToken = options.accessToken;
  }

  initialize(): boolean {
    if (this.map) return true;
    if (
      !this.runtime.supported({
        failIfMajorPerformanceCaveat: this.presentation.quality !== "low",
      })
    ) {
      return false;
    }

    initializationCount += 1;
    this.metrics.initializationCount = initializationCount;
    this.initStartedAt = performance.now();
    const camera = this.resolvePresentationCamera();
    this.map = new this.runtime.Map({
      container: this.container,
      style: "mapbox://styles/mapbox/standard",
      center: camera.center,
      zoom: camera.zoom,
      pitch: camera.pitch,
      bearing: camera.bearing,
      antialias: this.presentation.quality === "high",
      attributionControl: true,
      trackResize: true,
      respectPrefersReducedMotion: true,
      config: {
        basemap: basemapConfiguration(this.presentation),
      },
    });

    this.map.on("load", this.handleLoad);
    this.map.on("error", this.handleError);
    this.map.on("movestart", this.handleMoveStart);
    this.map.on("moveend", this.handleMoveEnd);
    this.observeLongTasks();
    return true;
  }

  private readonly handleLoad = () => {
    if (!this.map) return;
    this.ready = true;
    this.metrics.initializationDurationMs = performance.now() - this.initStartedAt;
    // Initialization is measured separately; the long-task budget covers the usable map.
    this.metrics.longTaskCount = 0;
    this.applyPresentation(this.presentation, false);
    this.callbacks.onReady();
    this.emitMetrics();
  };

  private readonly handleError = (event: ErrorEvent) => {
    const message = event.error?.message || "Mapbox reported an unknown rendering error.";
    this.metrics.failure = message;
    this.callbacks.onError(message);
    this.emitMetrics();
  };

  private readonly handleMoveStart = () => {
    this.movementStartedAt = performance.now();
  };

  private readonly handleMoveEnd = () => {
    this.updateBeaconDisclosure();
    this.updateSelectedBuildingFeatures();
    if (this.movementStartedAt !== null) {
      this.metrics.lastInteractionDurationMs = performance.now() - this.movementStartedAt;
      this.movementStartedAt = null;
      this.emitMetrics();
    }
  };

  private observeLongTasks() {
    if (!("PerformanceObserver" in window)) return;

    try {
      this.longTaskObserver = new PerformanceObserver((list) => {
        this.metrics.longTaskCount += list.getEntries().length;
        this.emitMetrics();
      });
      this.longTaskObserver.observe({ type: "longtask", buffered: true });
    } catch {
      this.longTaskObserver = null;
    }
  }

  private emitMetrics() {
    const memory = (performance as PerformanceWithMemory).memory;
    this.metrics.approximateHeapMb = memory
      ? Math.round((memory.usedJSHeapSize / 1024 / 1024) * 10) / 10
      : null;
    this.callbacks.onMetrics({ ...this.metrics });
  }

  applyPresentation(presentation: WorldPresentation, moveCamera = true) {
    this.presentation = presentation;
    if (!this.map || !this.ready) return;

    Object.entries(basemapConfiguration(presentation)).forEach(([name, value]) => {
      this.map?.setConfigProperty("basemap", name, value);
    });
    this.map.setFog(fogForPresentation(presentation));
    if (this.map.getLayer(BEACON_LAYER_ID)) {
      this.map.setPaintProperty(
        BEACON_LAYER_ID,
        "circle-color",
        WORLD_TREATMENTS[presentation.treatment].accent,
      );
      this.map.setPaintProperty(
        BEACON_LAYER_ID,
        "circle-stroke-color",
        WORLD_TREATMENTS[presentation.treatment].accent,
      );
    }
    this.applyTerrain(presentation);

    if (moveCamera) {
      const camera = this.resolvePresentationCamera();
      this.map.easeTo({
        ...camera,
        duration: cameraDuration(this.prefersReducedMotion),
        essential: false,
      });
    }
  }

  private applyTerrain(presentation: WorldPresentation) {
    if (!this.map) return;
    const shouldShowTerrain =
      presentation.quality === "high" && presentation.show3d && presentation.terrainEnabled;

    if (shouldShowTerrain) {
      if (!this.map.getSource(TERRAIN_SOURCE_ID)) {
        this.map.addSource(TERRAIN_SOURCE_ID, {
          type: "raster-dem",
          url: "mapbox://mapbox.mapbox-terrain-dem-v1",
          tileSize: 512,
          maxzoom: 14,
        });
      }
      this.map.setTerrain({ source: TERRAIN_SOURCE_ID, exaggeration: 0.3 });
      return;
    }

    this.map.setTerrain(null);
  }

  syncDiscoveries(
    discoveries: readonly WorldDiscovery[],
    prominentDiscoveryIds?: readonly string[],
  ): BeaconPortalTarget[] {
    if (!this.map || !this.ready) return [];
    const prominentIds = prominentDiscoveryIds
      ? new Set(prominentDiscoveryIds)
      : new Set(discoveries.map((discovery) => discovery.id));
    const markerDiscoveries = discoveries.filter((discovery) =>
      prominentIds.has(discovery.id),
    );
    const activeIds = new Set(markerDiscoveries.map((discovery) => discovery.id));

    this.markerRecords.forEach((record, id) => {
      if (!activeIds.has(id)) {
        record.marker.remove();
        this.markerRecords.delete(id);
      }
    });

    markerDiscoveries.forEach((discovery, index) => {
      const coordinates = toMapboxCoordinates(discovery.location);
      const current = this.markerRecords.get(discovery.id);
      if (current) {
        current.marker.setLngLat(coordinates);
        return;
      }

      const element = document.createElement("div");
      element.className = "mapbox-beacon-host";
      element.dataset.rank = String(discovery.rank ?? index + 1);
      const marker = new this.runtime.Marker({
        element,
        anchor: "center",
        altitude: 2,
        occludedOpacity: 0.28,
        offset: [0, -3],
        pitchAlignment: "viewport",
      })
        .setLngLat(coordinates)
        .addTo(this.map as MapboxMap);
      this.markerRecords.set(discovery.id, { marker, element });
    });

    this.syncHybridLayer(discoveries, prominentDiscoveryIds !== undefined);
    this.updateBeaconDisclosure();
    this.metrics.beaconCount = discoveries.length;
    const viewportWidth = this.container.getBoundingClientRect().width;
    this.metrics.visibleBeaconCount =
      viewportWidth > 0 && viewportWidth <= 760
        ? Math.min(6, markerDiscoveries.length)
        : markerDiscoveries.length;
    this.emitMetrics();
    return markerDiscoveries.flatMap((discovery) => {
      const record = this.markerRecords.get(discovery.id);
      return record ? [{ id: discovery.id, element: record.element }] : [];
    });
  }

  private updateBeaconDisclosure() {
    if (!this.map) return;
    const disclosure = beaconDisclosureForZoom(this.map.getZoom());
    this.markerRecords.forEach(({ element }) => {
      element.dataset.disclosure = disclosure;
    });
  }

  private readonly handleContextClick = (event: MapLayerMouseEvent) => {
    const id = event.features?.[0]?.toJSON().properties?.id;
    if (typeof id === "string") this.callbacks.onDiscoverySelect?.(id);
  };

  private readonly handleContextEnter = () => {
    if (this.map) this.map.getCanvas().style.cursor = "pointer";
  };

  private readonly handleContextLeave = () => {
    if (this.map) this.map.getCanvas().style.cursor = "";
  };

  private syncHybridLayer(discoveries: readonly WorldDiscovery[], denseContext: boolean) {
    if (!this.map) return;
    const data = discoveryFeatureCollection(discoveries);
    const source = this.map.getSource(BEACON_SOURCE_ID) as GeoJSONSource | undefined;

    if (source) {
      source.setData(data);
      return;
    }

    this.map.addSource(BEACON_SOURCE_ID, { type: "geojson", data });
    this.map.addLayer({
      id: BEACON_LAYER_ID,
      type: "circle",
      source: BEACON_SOURCE_ID,
      slot: "top",
      paint: {
        "circle-radius": denseContext
          ? [
              "case",
              ["boolean", ["feature-state", "selected"], false],
              7,
              ["interpolate", ["linear"], ["zoom"], 11, 1.8, 15, 3.2],
            ]
          : ["interpolate", ["linear"], ["zoom"], 11, 4, 15, 10],
        "circle-color": WORLD_TREATMENTS[this.presentation.treatment].accent,
        "circle-opacity": denseContext
          ? ["case", ["boolean", ["feature-state", "selected"], false], 0.95, 0.52]
          : 0.05,
        "circle-stroke-color": WORLD_TREATMENTS[this.presentation.treatment].accent,
        "circle-stroke-opacity": denseContext ? 0.72 : 0.18,
        "circle-stroke-width": denseContext ? 0.8 : 1,
      },
    });
    if (denseContext) {
      this.map.addLayer({
        id: BEACON_HIT_LAYER_ID,
        type: "circle",
        source: BEACON_SOURCE_ID,
        slot: "top",
        paint: {
          "circle-radius": 12,
          "circle-color": "#000000",
          "circle-opacity": 0,
        },
      });
    }
    if (denseContext && !this.contextInteractionBound) {
      this.map.on("click", BEACON_HIT_LAYER_ID, this.handleContextClick);
      this.map.on("mouseenter", BEACON_HIT_LAYER_ID, this.handleContextEnter);
      this.map.on("mouseleave", BEACON_HIT_LAYER_ID, this.handleContextLeave);
      this.contextInteractionBound = true;
    }
  }

  syncJourney(
    stops: readonly WorldDiscovery[],
    authoredPathCoordinates?: readonly (readonly [number, number])[] | null,
  ) {
    if (!this.map || !this.ready) return;
    if (
      stops.length < 2 &&
      (!authoredPathCoordinates || authoredPathCoordinates.length < 2)
    ) {
      this.removeJourney();
      return;
    }

    const data = journeyFeatureCollection(stops, authoredPathCoordinates);
    const source = this.map.getSource(JOURNEY_SOURCE_ID) as GeoJSONSource | undefined;
    if (source) {
      source.setData(data);
      return;
    }

    this.map.addSource(JOURNEY_SOURCE_ID, { type: "geojson", data });
    this.map.addLayer({
      id: JOURNEY_CASING_LAYER_ID,
      type: "line",
      source: JOURNEY_SOURCE_ID,
      slot: "top",
      layout: {
        "line-cap": "round",
        "line-join": "round",
      },
      paint: {
        "line-color": "#FFF8EA",
        "line-opacity": 0.94,
        "line-width": ["interpolate", ["linear"], ["zoom"], 13, 5, 16, 11],
      },
    });
    this.map.addLayer({
      id: JOURNEY_LINE_LAYER_ID,
      type: "line",
      source: JOURNEY_SOURCE_ID,
      slot: "top",
      layout: {
        "line-cap": "round",
        "line-join": "round",
      },
      paint: {
        "line-color": "#F05A43",
        "line-opacity": 0.96,
        "line-width": ["interpolate", ["linear"], ["zoom"], 13, 2.5, 16, 5],
      },
    });
  }

  private removeJourney() {
    if (!this.map) return;
    if (this.map.getLayer(JOURNEY_LINE_LAYER_ID)) {
      this.map.removeLayer(JOURNEY_LINE_LAYER_ID);
    }
    if (this.map.getLayer(JOURNEY_CASING_LAYER_ID)) {
      this.map.removeLayer(JOURNEY_CASING_LAYER_ID);
    }
    if (this.map.getSource(JOURNEY_SOURCE_ID)) {
      this.map.removeSource(JOURNEY_SOURCE_ID);
    }
  }

  frameDiscovery(discovery: WorldDiscovery | null) {
    if (!this.map) return;
    if (this.selectedContextId && this.map.getSource(BEACON_SOURCE_ID)) {
      this.map.setFeatureState(
        { source: BEACON_SOURCE_ID, id: this.selectedContextId },
        { selected: false },
      );
    }
    this.selectedContextId = discovery?.id ?? null;
    if (this.selectedContextId && this.map.getSource(BEACON_SOURCE_ID)) {
      this.map.setFeatureState(
        { source: BEACON_SOURCE_ID, id: this.selectedContextId },
        { selected: true },
      );
    }
    if (!discovery) {
      this.pendingBuildingSelection = null;
      this.clearSelectedBuildingFeatures();
      this.recenterToVilnius();
      return;
    }
    this.pendingBuildingSelection = discovery;
    const { width, height } = this.container.getBoundingClientRect();
    const selectedCamera =
      this.presentation.pitchOverride !== null && this.presentation.pitchOverride <= 10
        ? {
            zoom: Math.max(this.map.getZoom(), width <= 760 ? 14.35 : 14.7),
            pitch: this.presentation.pitchOverride,
            bearing: this.presentation.bearingOverride ?? 0,
          }
        : getSelectedWorldCamera(width);
    this.map.easeTo({
      center: toMapboxCoordinates(discovery.location),
      ...selectedCamera,
      padding: getSelectionPadding(width, height),
      duration: cameraDuration(this.prefersReducedMotion),
      essential: false,
    });
  }

  framePreview(discovery: WorldDiscovery | null) {
    if (!this.map || !discovery) return;
    this.map.easeTo({
      center: toMapboxCoordinates(discovery.location),
      duration: this.prefersReducedMotion ? 0 : 420,
      essential: false,
    });
  }

  private clearSelectedBuildingFeatures() {
    if (!this.map) return;
    this.selectedBuildingFeatures.forEach((feature) => {
      try {
        this.map?.setFeatureState(feature, { select: false });
      } catch {
        // Evolving Standard tiles can invalidate a previously rendered feature reference.
      }
    });
    this.selectedBuildingFeatures = [];
    this.metrics.selectedBuildingFeatures = null;
  }

  private updateSelectedBuildingFeatures() {
    if (!this.map || !this.pendingBuildingSelection) return;
    this.clearSelectedBuildingFeatures();
    const point = this.map.project(
      toMapboxCoordinates(this.pendingBuildingSelection.location),
    );

    try {
      const features = this.map.queryRenderedFeatures(point, {
        target: { featuresetId: "buildings", importId: "basemap" },
      });
      const dimensional = features.filter(
        (feature) => feature.properties?.group === "building-3d",
      );
      this.selectedBuildingFeatures = dimensional.slice(0, 8);
      this.selectedBuildingFeatures.forEach((feature) => {
        this.map?.setFeatureState(feature, { select: true });
      });
      this.metrics.selectedBuildingFeatures = this.selectedBuildingFeatures.length;
    } catch {
      this.metrics.selectedBuildingFeatures = 0;
    }
    this.emitMetrics();
  }

  requestUserLocation() {
    if (!this.map) {
      this.callbacks.onLocationState("Map unavailable; location was not requested.");
      return;
    }

    if (!("geolocation" in navigator)) {
      this.callbacks.onLocationState(
        "Location is unavailable; returned to central Vilnius.",
      );
      this.recenterToVilnius();
      return;
    }

    this.callbacks.onLocationState("Requesting this device’s location…");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const coordinates: LngLatLike = [
          position.coords.longitude,
          position.coords.latitude,
        ];
        this.locationMarker?.remove();
        const element = document.createElement("div");
        element.className = "mapbox-user-location";
        element.setAttribute("aria-label", "Approximate current location");
        this.locationMarker = new this.runtime.Marker({ element, anchor: "center" })
          .setLngLat(coordinates)
          .addTo(this.map as MapboxMap);
        this.map?.easeTo({
          center: coordinates,
          zoom: Math.max(this.map.getZoom(), 14.1),
          duration: cameraDuration(this.prefersReducedMotion),
          essential: false,
        });
        this.callbacks.onLocationState(
          "Using this session’s approximate location; nothing was stored.",
        );
      },
      () => {
        this.callbacks.onLocationState(
          "Location was denied or unavailable; showing Vilnius.",
        );
        this.recenterToVilnius();
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 60_000 },
    );
  }

  private recenterToVilnius() {
    const camera = this.resolvePresentationCamera();
    this.map?.easeTo({
      ...camera,
      duration: cameraDuration(this.prefersReducedMotion),
      essential: false,
    });
  }

  private resolvePresentationCamera() {
    return resolveResponsiveWorldCamera(
      this.presentation,
      this.container.getBoundingClientRect().width,
    );
  }

  resize() {
    this.map?.resize();
  }

  destroy() {
    this.clearSelectedBuildingFeatures();
    this.longTaskObserver?.disconnect();
    this.longTaskObserver = null;
    this.locationMarker?.remove();
    this.locationMarker = null;
    this.markerRecords.forEach(({ marker }) => marker.remove());
    this.markerRecords.clear();
    if (this.contextInteractionBound) {
      this.map?.off("click", BEACON_HIT_LAYER_ID, this.handleContextClick);
      this.map?.off("mouseenter", BEACON_HIT_LAYER_ID, this.handleContextEnter);
      this.map?.off("mouseleave", BEACON_HIT_LAYER_ID, this.handleContextLeave);
      this.contextInteractionBound = false;
    }
    this.map?.off("load", this.handleLoad);
    this.map?.off("error", this.handleError);
    this.map?.off("movestart", this.handleMoveStart);
    this.map?.off("moveend", this.handleMoveEnd);
    this.map?.remove();
    this.map = null;
    this.ready = false;
  }
}
