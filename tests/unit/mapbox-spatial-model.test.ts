import { describe, expect, it } from "vitest";

import {
  beaconDisclosureForZoom,
  cameraDuration,
  DEFAULT_WORLD_PRESENTATION,
  getSelectedWorldCamera,
  getSelectionPadding,
  POCKET_WORLD_CAMERA_STUDIES,
  PLAYFUL_3D_TREATMENTS,
  PRODUCTION_EXPLORE_PRESENTATION,
  resolveResponsiveWorldCamera,
  resolveWorldCamera,
  toMapboxCoordinates,
  WORLD_TREATMENTS,
} from "@/features/world/mapbox-spatial-model";

describe("Mapbox spatial model", () => {
  it("preserves Mapbox longitude-latitude coordinate order", () => {
    expect(toMapboxCoordinates({ longitude: 25.2866, latitude: 54.6872 })).toEqual([
      25.2866, 54.6872,
    ]);
  });

  it("keeps selected content clear of desktop and mobile detail surfaces", () => {
    expect(getSelectionPadding(1440, 900)).toEqual({
      top: 96,
      right: 720,
      bottom: 84,
      left: 115,
    });
    expect(getSelectionPadding(390, 844)).toEqual({
      top: 101,
      right: 22,
      bottom: 405,
      left: 22,
    });
  });

  it("removes authored camera duration for reduced motion", () => {
    expect(cameraDuration(true)).toBe(0);
    expect(cameraDuration(false)).toBe(680);
  });

  it("uses the local Pocket World by default and applies study overrides", () => {
    const overridden = resolveWorldCamera({
      ...DEFAULT_WORLD_PRESENTATION,
      zoomOverride: 15.5,
      pitchOverride: 45,
      bearingOverride: 0,
    });
    const original = resolveWorldCamera(DEFAULT_WORLD_PRESENTATION);

    expect(overridden.zoom).toBe(15.5);
    expect(overridden.pitch).toBe(45);
    expect(overridden.bearing).toBe(0);
    expect(original.zoom).toBe(15.25);
    expect(original.pitch).toBe(67);
    expect(original.bearing).toBe(-32);
  });

  it("covers eight serious cameras across the requested zoom and pitch range", () => {
    const studies = Object.values(POCKET_WORLD_CAMERA_STUDIES);

    expect(studies).toHaveLength(8);
    expect(Math.min(...studies.map((study) => study.camera.zoom))).toBe(14);
    expect(Math.max(...studies.map((study) => study.camera.zoom))).toBe(16);
    expect(Math.min(...studies.map((study) => study.camera.pitch))).toBe(45);
    expect(Math.max(...studies.map((study) => study.camera.pitch))).toBe(72);
    expect(new Set(studies.map((study) => study.scale))).toEqual(
      new Set(["city", "district", "local"]),
    );
  });

  it("uses a controlled closer camera for selection and zoom-based Beacon disclosure", () => {
    expect(resolveResponsiveWorldCamera(DEFAULT_WORLD_PRESENTATION, 390)).toEqual({
      center: [25.2866, 54.6872],
      zoom: 15.5,
      pitch: 62,
      bearing: -27,
    });
    expect(getSelectedWorldCamera(1440)).toEqual({ zoom: 16.05, pitch: 68, bearing: -26 });
    expect(getSelectedWorldCamera(390)).toEqual({ zoom: 15.7, pitch: 62, bearing: -27 });
    expect(beaconDisclosureForZoom(14)).toBe("broad");
    expect(beaconDisclosureForZoom(14.5)).toBe("near");
    expect(beaconDisclosureForZoom(15.25)).toBe("close");
  });

  it("defines three distinct Mapbox Standard custom-theme journey palettes", () => {
    const bright = WORLD_TREATMENTS["bright-journey"];
    const printed = WORLD_TREATMENTS["printed-atlas"];
    const street = WORLD_TREATMENTS["street-playground"];

    expect([bright.theme, printed.theme, street.theme]).toEqual([
      "custom",
      "custom",
      "custom",
    ]);
    expect(bright.colors?.colorWater).toBe("#6BBEF5");
    expect(printed.colors?.colorLand).toBe("#E9E0D0");
    expect(street.colors?.colorBuildings).toBe("#F08BAC");
    expect(
      new Set([bright.camera.pitch, printed.camera.pitch, street.camera.pitch]).size,
    ).toBe(3);
  });

  it("defines exactly three pitched Playful 3D treatments with mobile cameras", () => {
    expect(PLAYFUL_3D_TREATMENTS).toEqual([
      "bright-pocket",
      "printed-pocket",
      "street-pocket",
    ]);

    PLAYFUL_3D_TREATMENTS.forEach((id) => {
      const treatment = WORLD_TREATMENTS[id];
      expect(treatment.camera.zoom).toBeGreaterThanOrEqual(15);
      expect(treatment.camera.zoom).toBeLessThanOrEqual(15.5);
      expect(treatment.camera.pitch).toBeGreaterThanOrEqual(60);
      expect(treatment.camera.pitch).toBeLessThanOrEqual(68);
      expect(treatment.mobileCamera?.zoom).toBeGreaterThanOrEqual(15.3);
      expect(treatment.mobileCamera?.zoom).toBeLessThanOrEqual(15.7);
      expect(treatment.mobileCamera?.pitch).toBeGreaterThanOrEqual(57);
      expect(treatment.mobileCamera?.pitch).toBeLessThanOrEqual(64);
    });

    expect(WORLD_TREATMENTS["street-pocket"].colors?.colorBuildings).toBe("#D6CABA");
  });

  it("locks production Explore to the refined Bright Pocket contract", () => {
    const bright = WORLD_TREATMENTS["bright-pocket"];

    expect(PRODUCTION_EXPLORE_PRESENTATION).toMatchObject({
      treatment: "bright-pocket",
      lightPreset: "day",
      quality: "medium",
      show3d: true,
      terrainEnabled: false,
    });
    expect(bright.camera).toEqual({
      center: [25.2837, 54.6848],
      zoom: 15.1,
      pitch: 64,
      bearing: -28,
    });
    expect(bright.colors?.colorBuildings).toBe("#CFC2AD");
    expect(bright.colors?.colorRoads).toBe("#F8F0DF");
  });
});
