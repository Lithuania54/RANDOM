import { beforeEach, describe, expect, it, vi } from "vitest";

import { vilniusDiscoveries } from "@/data/seed/vilnius-discoveries";
import { getAuthoredJourneyStops } from "@/features/journeys/authored-vilnius-journey";
import { rankMockDiscoveries } from "@/features/recommendations/mock-ranking";
import { MapboxAdapter, type MapboxRuntime } from "@/features/world/mapbox-adapter";
import { DEFAULT_WORLD_PRESENTATION } from "@/features/world/mapbox-spatial-model";

type EventHandler = (...arguments_: unknown[]) => void;

class FakeMap {
  static instances: FakeMap[] = [];
  handlers = new Map<string, Set<EventHandler>>();
  remove = vi.fn();
  resize = vi.fn();
  easeTo = vi.fn();
  setConfigProperty = vi.fn();
  setPaintProperty = vi.fn();
  setFog = vi.fn();
  setTerrain = vi.fn();
  setFeatureState = vi.fn();
  addSource = vi.fn();
  addLayer = vi.fn();
  removeLayer = vi.fn();
  removeSource = vi.fn();
  project = vi.fn(() => ({ x: 120, y: 160 }));
  queryRenderedFeatures = vi.fn(() => [
    { id: "building-1", properties: { group: "building-3d" } },
  ]);
  sources = new Map<string, { setData: ReturnType<typeof vi.fn> }>();

  constructor(public options: unknown) {
    FakeMap.instances.push(this);
  }

  on(name: string, handler: EventHandler) {
    const handlers = this.handlers.get(name) ?? new Set<EventHandler>();
    handlers.add(handler);
    this.handlers.set(name, handlers);
    return this;
  }

  off(name: string, handler: EventHandler) {
    this.handlers.get(name)?.delete(handler);
    return this;
  }

  emit(name: string, ...arguments_: unknown[]) {
    this.handlers.get(name)?.forEach((handler) => handler(...arguments_));
  }

  getSource(id: string) {
    return this.sources.get(id);
  }

  getLayer(id: string) {
    return id === "stage3-beacon-echoes" ? {} : undefined;
  }

  getZoom() {
    return 13;
  }
}

class FakeMarker {
  static instances: FakeMarker[] = [];
  remove = vi.fn();
  setLngLat = vi.fn(() => this);
  addTo = vi.fn(() => this);

  constructor(public options: Record<string, unknown> = {}) {
    FakeMarker.instances.push(this);
  }
}

function runtime(): MapboxRuntime {
  return {
    Map: FakeMap,
    Marker: FakeMarker,
    accessToken: "",
    supported: vi.fn(() => true),
  } as unknown as MapboxRuntime;
}

function createAdapter(prefersReducedMotion = false) {
  const callbacks = {
    onReady: vi.fn(),
    onError: vi.fn(),
    onMetrics: vi.fn(),
    onLocationState: vi.fn(),
  };
  const adapter = new MapboxAdapter(runtime(), {
    container: document.createElement("div"),
    accessToken: "pk.test-only",
    presentation: DEFAULT_WORLD_PRESENTATION,
    prefersReducedMotion,
    ...callbacks,
  });
  return { adapter, callbacks };
}

describe("Mapbox adapter lifecycle", () => {
  beforeEach(() => {
    FakeMap.instances = [];
    FakeMarker.instances = [];
  });

  it("initializes once and does not remount for lens, selection, or Beacon updates", () => {
    const { adapter, callbacks } = createAdapter();
    const discoveries = rankMockDiscoveries(vilniusDiscoveries, "for-you");

    expect(adapter.initialize()).toBe(true);
    expect(adapter.initialize()).toBe(true);
    expect(FakeMap.instances).toHaveLength(1);

    const map = FakeMap.instances[0];
    map.emit("load");
    adapter.applyPresentation({ ...DEFAULT_WORLD_PRESENTATION, lens: "quiet" });
    adapter.syncDiscoveries(discoveries);
    adapter.frameDiscovery(discoveries[0]);
    adapter.syncDiscoveries(rankMockDiscoveries(vilniusDiscoveries, "tonight"));

    expect(FakeMap.instances).toHaveLength(1);
    expect(callbacks.onReady).toHaveBeenCalledOnce();
    expect(
      FakeMarker.instances.filter((marker) => marker.remove.mock.calls.length === 0),
    ).toHaveLength(9);
    expect(map.easeTo).toHaveBeenCalled();
  });

  it("keeps terrain opt-in and gives Beacons physical depth and progressive disclosure", () => {
    const { adapter } = createAdapter();
    const discoveries = rankMockDiscoveries(vilniusDiscoveries, "for-you");

    adapter.initialize();
    const map = FakeMap.instances[0];
    map.emit("load");
    expect(map.setTerrain).toHaveBeenLastCalledWith(null);

    adapter.applyPresentation({
      ...DEFAULT_WORLD_PRESENTATION,
      terrainEnabled: true,
    });
    expect(map.setTerrain).toHaveBeenLastCalledWith({
      source: "stage3-vilnius-terrain",
      exaggeration: 0.3,
    });

    const targets = adapter.syncDiscoveries(discoveries);
    expect(FakeMarker.instances[0].options).toMatchObject({
      altitude: 2,
      occludedOpacity: 0.28,
      pitchAlignment: "viewport",
    });
    expect(targets[0].element.dataset.disclosure).toBe("broad");
    expect(targets[0].element.dataset.rank).toBe("1");
  });

  it("descends to selection and restores the authored local camera on close", () => {
    const { adapter } = createAdapter();
    const discoveries = rankMockDiscoveries(vilniusDiscoveries, "for-you");

    adapter.initialize();
    const map = FakeMap.instances[0];
    map.emit("load");
    adapter.frameDiscovery(discoveries[0]);
    map.emit("moveend");

    expect(map.easeTo).toHaveBeenLastCalledWith(
      expect.objectContaining({ zoom: 15.7, pitch: 62, bearing: -27 }),
    );
    expect(map.queryRenderedFeatures).toHaveBeenCalledWith(
      { x: 120, y: 160 },
      { target: { featuresetId: "buildings", importId: "basemap" } },
    );
    expect(map.setFeatureState).toHaveBeenCalledWith(
      expect.objectContaining({ id: "building-1" }),
      { select: true },
    );

    adapter.frameDiscovery(null);
    expect(map.easeTo).toHaveBeenLastCalledWith(
      expect.objectContaining({ zoom: 15.25, pitch: 67, bearing: -32 }),
    );
  });

  it("draws one paper-cased geographic journey without another map instance", () => {
    const { adapter } = createAdapter();
    const discoveries = getAuthoredJourneyStops(vilniusDiscoveries, "for-you");

    adapter.initialize();
    const map = FakeMap.instances[0];
    map.emit("load");
    adapter.syncJourney(discoveries);

    expect(FakeMap.instances).toHaveLength(1);
    expect(map.addSource).toHaveBeenCalledWith(
      "stage3-playful-journey",
      expect.objectContaining({ type: "geojson" }),
    );
    expect(map.addLayer).toHaveBeenCalledWith(
      expect.objectContaining({ id: "stage3-playful-journey-casing", type: "line" }),
    );
    expect(map.addLayer).toHaveBeenCalledWith(
      expect.objectContaining({ id: "stage3-playful-journey-line", type: "line" }),
    );
    expect(map.addSource).toHaveBeenCalledWith(
      "stage3-playful-journey",
      expect.objectContaining({
        data: expect.objectContaining({
          features: [
            expect.objectContaining({
              geometry: {
                type: "LineString",
                coordinates: [
                  [25.266787, 54.6916655],
                  [25.2774967, 54.6793497],
                  [25.2936202, 54.6810335],
                  [25.2971925, 54.6836941],
                ],
              },
            }),
          ],
        }),
      }),
    );
  });

  it("uses an explicitly authored path when supplied, without turning it into navigation", () => {
    const { adapter } = createAdapter();
    const discoveries = getAuthoredJourneyStops(vilniusDiscoveries, "for-you");

    adapter.initialize();
    const map = FakeMap.instances[0];
    map.emit("load");
    adapter.syncJourney(discoveries, [
      [25.266787, 54.6916655],
      [25.2774967, 54.6793497],
      [25.2936202, 54.6810335],
    ]);

    expect(map.addSource).toHaveBeenCalledWith(
      "stage3-playful-journey",
      expect.objectContaining({
        data: expect.objectContaining({
          features: [
            expect.objectContaining({
              properties: { kind: "authored-path", navigation: false },
              geometry: expect.objectContaining({
                coordinates: [
                  [25.266787, 54.6916655],
                  [25.2774967, 54.6793497],
                  [25.2936202, 54.6810335],
                ],
              }),
            }),
          ],
        }),
      }),
    );
  });

  it("uses one small, reduced-motion-aware camera reframe for recommendation previews", () => {
    const discoveries = rankMockDiscoveries(vilniusDiscoveries, "for-you");
    const { adapter } = createAdapter();

    adapter.initialize();
    const map = FakeMap.instances[0];
    map.emit("load");
    adapter.framePreview(discoveries[1]);

    expect(FakeMap.instances).toHaveLength(1);
    expect(map.easeTo).toHaveBeenLastCalledWith({
      center: [discoveries[1].location.longitude, discoveries[1].location.latitude],
      duration: 420,
      essential: false,
    });

    const reduced = createAdapter(true);
    reduced.adapter.initialize();
    const reducedMap = FakeMap.instances[1];
    reducedMap.emit("load");
    reduced.adapter.framePreview(discoveries[2]);

    expect(reducedMap.easeTo).toHaveBeenLastCalledWith(
      expect.objectContaining({ duration: 0 }),
    );
  });

  it("removes markers, listeners, and the map on final teardown", () => {
    const { adapter } = createAdapter();
    adapter.initialize();
    const map = FakeMap.instances[0];
    map.emit("load");
    adapter.syncDiscoveries(rankMockDiscoveries(vilniusDiscoveries, "for-you"));

    adapter.destroy();

    expect(map.remove).toHaveBeenCalledOnce();
    expect(
      FakeMarker.instances.every((marker) => marker.remove.mock.calls.length === 1),
    ).toBe(true);
    expect(map.handlers.get("load")?.size).toBe(0);
    expect(map.handlers.get("error")?.size).toBe(0);
  });

  it("reports unsupported WebGL without constructing a map", () => {
    const unsupportedRuntime = runtime();
    unsupportedRuntime.supported = vi.fn(() => false);
    const adapter = new MapboxAdapter(unsupportedRuntime, {
      container: document.createElement("div"),
      accessToken: "pk.test-only",
      presentation: DEFAULT_WORLD_PRESENTATION,
      prefersReducedMotion: true,
      onReady: vi.fn(),
      onError: vi.fn(),
      onMetrics: vi.fn(),
      onLocationState: vi.fn(),
    });

    expect(adapter.initialize()).toBe(false);
    expect(FakeMap.instances).toHaveLength(0);
  });
});
