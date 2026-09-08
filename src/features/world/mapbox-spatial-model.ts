import type { GeographicPoint, LensId } from "@/features/discoveries/discovery";

export type MapLightPreset = "dawn" | "day" | "dusk" | "night";
export type MapQualityTier = "high" | "medium" | "low";
export type WorldTreatmentId =
  | "natural"
  | "monochrome"
  | "realistic"
  | "atlas"
  | "bright-journey"
  | "printed-atlas"
  | "street-playground"
  | "bright-pocket"
  | "printed-pocket"
  | "street-pocket";
export type Playful3DTreatmentId = "bright-pocket" | "printed-pocket" | "street-pocket";
export type PocketWorldScaleId = "city" | "district" | "local";
export type PocketWorldCameraStudyId =
  | "city-overview"
  | "city-river-axis"
  | "district-northwest"
  | "district-river"
  | "local-quiet"
  | "local-model"
  | "local-deep"
  | "local-intimate";
export type MapSurfaceStatus =
  "loading" | "token-missing" | "webgl-unsupported" | "error" | "ready";

export interface WorldCamera {
  center: [longitude: number, latitude: number];
  zoom: number;
  pitch: number;
  bearing: number;
}

export interface WorldTreatment {
  id: WorldTreatmentId;
  studyLabel: string;
  name: string;
  intent: string;
  theme: "default" | "faded" | "monochrome" | "custom";
  accent: string;
  labelDensity: "quiet" | "balanced";
  atmosphere?: "editorial" | "bright-pocket" | "printed-pocket" | "street-pocket";
  colors?: Record<string, string>;
  camera: WorldCamera;
  mobileCamera?: WorldCamera;
}

export interface PocketWorldScale {
  id: PocketWorldScaleId;
  label: string;
  intent: string;
  approximateRadiusKm: number;
  camera: WorldCamera;
}

export interface PocketWorldCameraStudy {
  id: PocketWorldCameraStudyId;
  scale: PocketWorldScaleId;
  label: string;
  question: string;
  camera: WorldCamera;
}

export interface WorldPresentation {
  treatment: WorldTreatmentId;
  lightPreset: MapLightPreset;
  quality: MapQualityTier;
  show3d: boolean;
  terrainEnabled: boolean;
  lens: LensId;
  worldScale: PocketWorldScaleId;
  cameraStudy: PocketWorldCameraStudyId | null;
  zoomOverride: number | null;
  pitchOverride: number | null;
  bearingOverride: number | null;
}

export interface MapPerformanceMetrics {
  initializationCount: number;
  initializationDurationMs: number | null;
  beaconCount: number;
  visibleBeaconCount: number;
  longTaskCount: number;
  lastInteractionDurationMs: number | null;
  approximateHeapMb: number | null;
  selectedBuildingFeatures: number | null;
  failure: string | null;
}

export interface SelectionPadding {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export const VILNIUS_ORIGIN: [longitude: number, latitude: number] = [25.2866, 54.6872];
export const PLAYFUL_3D_ORIGIN: [longitude: number, latitude: number] = [25.2837, 54.6848];
export const PLAYFUL_3D_MOBILE_ORIGIN: [longitude: number, latitude: number] = [
  25.2856992, 54.6780388,
];

export const POCKET_WORLD_SCALES: Record<PocketWorldScaleId, PocketWorldScale> = {
  city: {
    id: "city",
    label: "City context",
    intent:
      "A broad orientation frame that keeps the Neris, Old Town, and adjacent districts legible.",
    approximateRadiusKm: 4,
    camera: {
      center: VILNIUS_ORIGIN,
      zoom: 14,
      pitch: 50,
      bearing: -24,
    },
  },
  district: {
    id: "district",
    label: "District context",
    intent:
      "A neighborhood-scale field where street structure and building mass begin to work together.",
    approximateRadiusKm: 2.2,
    camera: {
      center: VILNIUS_ORIGIN,
      zoom: 14.65,
      pitch: 60,
      bearing: -30,
    },
  },
  local: {
    id: "local",
    label: "Local Pocket World",
    intent:
      "A current-area model where architecture is readable and recommendations feel anchored nearby.",
    approximateRadiusKm: 1.2,
    camera: {
      center: VILNIUS_ORIGIN,
      zoom: 15.25,
      pitch: 67,
      bearing: -32,
    },
  },
};

export const POCKET_WORLD_CAMERA_STUDIES: Record<
  PocketWorldCameraStudyId,
  PocketWorldCameraStudy
> = {
  "city-overview": {
    id: "city-overview",
    scale: "city",
    label: "City overview",
    question:
      "Does a restrained pitch preserve orientation without returning to a flat road map?",
    camera: { center: VILNIUS_ORIGIN, zoom: 14, pitch: 45, bearing: -12 },
  },
  "city-river-axis": {
    id: "city-river-axis",
    scale: "city",
    label: "City river axis",
    question: "Can the Neris provide a strong physical axis at the widest useful scale?",
    camera: { center: VILNIUS_ORIGIN, zoom: 14.25, pitch: 55, bearing: -32 },
  },
  "district-northwest": {
    id: "district-northwest",
    scale: "district",
    label: "District northwest",
    question:
      "Where do building volumes start to matter while Old Town remains recognizable?",
    camera: { center: VILNIUS_ORIGIN, zoom: 14.5, pitch: 60, bearing: -28 },
  },
  "district-river": {
    id: "district-river",
    scale: "district",
    label: "District river oblique",
    question: "Does a stronger bearing create depth, or merely make orientation harder?",
    camera: { center: VILNIUS_ORIGIN, zoom: 14.75, pitch: 65, bearing: -48 },
  },
  "local-quiet": {
    id: "local-quiet",
    scale: "local",
    label: "Local quiet",
    question: "Is zoom 15 enough for a physical model without narrowing discovery too far?",
    camera: { center: VILNIUS_ORIGIN, zoom: 15, pitch: 62, bearing: -24 },
  },
  "local-model": {
    id: "local-model",
    scale: "local",
    label: "Local model",
    question: "Does the balanced close camera produce the clearest Pocket World identity?",
    camera: { center: VILNIUS_ORIGIN, zoom: 15.25, pitch: 67, bearing: -32 },
  },
  "local-deep": {
    id: "local-deep",
    scale: "local",
    label: "Local deep",
    question: "How much additional building presence is worth the reduced visible radius?",
    camera: { center: VILNIUS_ORIGIN, zoom: 15.5, pitch: 70, bearing: -15 },
  },
  "local-intimate": {
    id: "local-intimate",
    scale: "local",
    label: "Local intimate",
    question:
      "Does zoom 16 become a useful place context or an overly narrow architectural fragment?",
    camera: { center: VILNIUS_ORIGIN, zoom: 16, pitch: 72, bearing: -42 },
  },
};

export const WORLD_TREATMENTS: Record<WorldTreatmentId, WorldTreatment> = {
  natural: {
    id: "natural",
    studyLabel: "A",
    name: "Natural Editorial",
    intent: "Warm daylight, grounded greens, and enough city context to orient calmly.",
    theme: "faded",
    accent: "#234e3f",
    labelDensity: "balanced",
    camera: {
      center: VILNIUS_ORIGIN,
      zoom: 13.25,
      pitch: 46,
      bearing: -10,
    },
  },
  monochrome: {
    id: "monochrome",
    studyLabel: "B",
    name: "Monochrome Earth",
    intent: "A low-noise stone study that gives Beacons and photography maximum authority.",
    theme: "monochrome",
    accent: "#265ec8",
    labelDensity: "quiet",
    camera: {
      center: VILNIUS_ORIGIN,
      zoom: 13.1,
      pitch: 34,
      bearing: 0,
    },
  },
  realistic: {
    id: "realistic",
    studyLabel: "C",
    name: "Soft Realistic",
    intent:
      "Standard's natural material detail and deeper camera create an Earth-like scene without satellite noise.",
    theme: "default",
    accent: "#d94a2f",
    labelDensity: "quiet",
    camera: {
      center: VILNIUS_ORIGIN,
      zoom: 13.65,
      pitch: 62,
      bearing: 24,
    },
  },
  atlas: {
    id: "atlas",
    studyLabel: "D",
    name: "Contemporary Atlas",
    intent:
      "A crisp, editorial city plan with an architectural bearing and restrained cobalt signal.",
    theme: "faded",
    accent: "#265ec8",
    labelDensity: "balanced",
    camera: {
      center: VILNIUS_ORIGIN,
      zoom: 13.45,
      pitch: 42,
      bearing: -28,
    },
  },
  "bright-journey": {
    id: "bright-journey",
    studyLabel: "JP-1",
    name: "Bright Journey",
    intent:
      "Paper-white land, clear blue water, green parks, and tomato route hierarchy for an optimistic trip surface.",
    theme: "custom",
    accent: "#F05A43",
    labelDensity: "balanced",
    colors: {
      colorLand: "#F4F0E6",
      colorWater: "#6BBEF5",
      colorGreenspace: "#73B85A",
      colorBuildings: "#E8DABF",
      colorRoads: "#FFF9ED",
      colorTrunks: "#F5C842",
      colorMotorways: "#F05A43",
      colorCommercial: "#F8D3DD",
      colorEducation: "#D9D0EE",
      colorMedical: "#F3B4A9",
      colorIndustrial: "#E1D3BD",
      colorPlaceLabels: "#161616",
      colorRoadLabels: "#4C4439",
    },
    camera: {
      center: VILNIUS_ORIGIN,
      zoom: 14.1,
      pitch: 32,
      bearing: -12,
    },
  },
  "printed-atlas": {
    id: "printed-atlas",
    studyLabel: "JP-2",
    name: "Printed City Atlas",
    intent:
      "Muted mineral inks and low pitch make geographic structure feel screen-printed and dependable.",
    theme: "custom",
    accent: "#8067C9",
    labelDensity: "balanced",
    colors: {
      colorLand: "#E9E0D0",
      colorWater: "#A7C9D8",
      colorGreenspace: "#A7B98F",
      colorBuildings: "#D2C1A6",
      colorRoads: "#F8F0E1",
      colorTrunks: "#DCB65C",
      colorMotorways: "#C8755B",
      colorCommercial: "#D8C2C2",
      colorEducation: "#C7BFD5",
      colorMedical: "#D6AAA1",
      colorIndustrial: "#CBBDA8",
      colorPlaceLabels: "#302C27",
      colorRoadLabels: "#5D554B",
    },
    camera: {
      center: VILNIUS_ORIGIN,
      zoom: 13.95,
      pitch: 20,
      bearing: 0,
    },
  },
  "street-playground": {
    id: "street-playground",
    studyLabel: "JP-3",
    name: "Street Playground",
    intent:
      "A bolder pasted-poster palette keeps streets legible while color blocks carry discovery energy.",
    theme: "custom",
    accent: "#161616",
    labelDensity: "quiet",
    colors: {
      colorLand: "#F2E7D3",
      colorWater: "#8067C9",
      colorGreenspace: "#73B85A",
      colorBuildings: "#F08BAC",
      colorRoads: "#FFF3C4",
      colorTrunks: "#F5C842",
      colorMotorways: "#F05A43",
      colorCommercial: "#F3C4D6",
      colorEducation: "#C9BDEC",
      colorMedical: "#F2A395",
      colorIndustrial: "#D5C4A7",
      colorPlaceLabels: "#161616",
      colorRoadLabels: "#332D27",
    },
    camera: {
      center: VILNIUS_ORIGIN,
      zoom: 14.25,
      pitch: 46,
      bearing: -28,
    },
  },
  "bright-pocket": {
    id: "bright-pocket",
    studyLabel: "3D-A",
    name: "Bright Pocket",
    intent:
      "A bright miniature daylight city with cream ground, blue water, green parks, neutral architecture, and tomato journey signal.",
    theme: "custom",
    accent: "#F05A43",
    labelDensity: "balanced",
    atmosphere: "bright-pocket",
    colors: {
      colorLand: "#F1EBDD",
      colorWater: "#75BCE8",
      colorGreenspace: "#80B96B",
      colorBuildings: "#CFC2AD",
      colorRoads: "#F8F0DF",
      colorTrunks: "#E8C66B",
      colorMotorways: "#D98260",
      colorCommercial: "#DDD0C6",
      colorEducation: "#D5CFE0",
      colorMedical: "#DCC9C2",
      colorIndustrial: "#CCC2B2",
      colorPlaceLabels: "#211F1B",
      colorRoadLabels: "#4B463E",
      colorBuildingHighlight: "#F2C766",
      colorBuildingSelect: "#E79A67",
    },
    camera: {
      center: PLAYFUL_3D_ORIGIN,
      zoom: 15.1,
      pitch: 64,
      bearing: -28,
    },
    mobileCamera: {
      center: PLAYFUL_3D_MOBILE_ORIGIN,
      zoom: 15.45,
      pitch: 60,
      bearing: -26,
    },
  },
  "printed-pocket": {
    id: "printed-pocket",
    studyLabel: "3D-B",
    name: "Printed Pocket",
    intent:
      "Stone and mineral print colors preserve dimensional shading while leaving discovery marks visibly authored.",
    theme: "custom",
    accent: "#8067C9",
    labelDensity: "balanced",
    atmosphere: "printed-pocket",
    colors: {
      colorLand: "#E6DDCD",
      colorWater: "#A0C4D0",
      colorGreenspace: "#A0B28B",
      colorBuildings: "#C9BCA8",
      colorRoads: "#F2EADB",
      colorTrunks: "#D1B56F",
      colorMotorways: "#BB806C",
      colorCommercial: "#D4C7BF",
      colorEducation: "#CEC6D6",
      colorMedical: "#D3BDB6",
      colorIndustrial: "#C8BEAE",
      colorPlaceLabels: "#302D28",
      colorRoadLabels: "#5A5349",
      colorBuildingHighlight: "#C7B4ED",
      colorBuildingSelect: "#9D83D2",
    },
    camera: {
      center: PLAYFUL_3D_ORIGIN,
      zoom: 15,
      pitch: 62,
      bearing: -31,
    },
    mobileCamera: {
      center: PLAYFUL_3D_MOBILE_ORIGIN,
      zoom: 15.35,
      pitch: 59,
      bearing: -29,
    },
  },
  "street-pocket": {
    id: "street-pocket",
    studyLabel: "3D-C",
    name: "Street Pocket",
    intent:
      "Neutral building mass carries the city while restrained purple, pink, and tomato signals supply street-poster energy.",
    theme: "custom",
    accent: "#F05A43",
    labelDensity: "quiet",
    atmosphere: "street-pocket",
    colors: {
      colorLand: "#EFE4D2",
      colorWater: "#9AB9D7",
      colorGreenspace: "#87AF72",
      colorBuildings: "#D6CABA",
      colorRoads: "#F8F0DE",
      colorTrunks: "#E0BC61",
      colorMotorways: "#D8755D",
      colorCommercial: "#DDCED1",
      colorEducation: "#D2C9DA",
      colorMedical: "#DEC4BF",
      colorIndustrial: "#CFC3B2",
      colorPlaceLabels: "#211E1C",
      colorRoadLabels: "#4A433C",
      colorBuildingHighlight: "#F2A9C2",
      colorBuildingSelect: "#D77AA2",
    },
    camera: {
      center: PLAYFUL_3D_ORIGIN,
      zoom: 15.2,
      pitch: 66,
      bearing: -24,
    },
    mobileCamera: {
      center: PLAYFUL_3D_MOBILE_ORIGIN,
      zoom: 15.5,
      pitch: 63,
      bearing: -24,
    },
  },
};

export const PLAYFUL_3D_TREATMENTS: readonly Playful3DTreatmentId[] = [
  "bright-pocket",
  "printed-pocket",
  "street-pocket",
];

export const DEFAULT_WORLD_PRESENTATION: WorldPresentation = {
  treatment: "atlas",
  lightPreset: "day",
  quality: "high",
  show3d: true,
  terrainEnabled: false,
  lens: "for-you",
  worldScale: "local",
  cameraStudy: null,
  zoomOverride: null,
  pitchOverride: null,
  bearingOverride: null,
};

export const PRODUCTION_EXPLORE_PRESENTATION: WorldPresentation = {
  treatment: "bright-pocket",
  lightPreset: "day",
  quality: "medium",
  show3d: true,
  terrainEnabled: false,
  lens: "for-you",
  worldScale: "local",
  cameraStudy: null,
  zoomOverride: null,
  pitchOverride: null,
  bearingOverride: null,
};

export function toMapboxCoordinates(
  point: GeographicPoint,
): [longitude: number, latitude: number] {
  return [point.longitude, point.latitude];
}

export function resolveWorldCamera(presentation: WorldPresentation): WorldCamera {
  const camera = presentation.cameraStudy
    ? POCKET_WORLD_CAMERA_STUDIES[presentation.cameraStudy].camera
    : presentation.treatment === "atlas"
      ? POCKET_WORLD_SCALES[presentation.worldScale].camera
      : WORLD_TREATMENTS[presentation.treatment].camera;

  return {
    ...camera,
    zoom: presentation.zoomOverride ?? camera.zoom,
    pitch: presentation.pitchOverride ?? camera.pitch,
    bearing: presentation.bearingOverride ?? camera.bearing,
  };
}

export function resolveResponsiveWorldCamera(
  presentation: WorldPresentation,
  viewportWidth: number,
): WorldCamera {
  const camera = resolveWorldCamera(presentation);
  const treatment = WORLD_TREATMENTS[presentation.treatment];
  const hasNoCameraOverrides =
    presentation.cameraStudy === null &&
    presentation.zoomOverride === null &&
    presentation.pitchOverride === null &&
    presentation.bearingOverride === null;
  if (
    viewportWidth > 0 &&
    viewportWidth <= 760 &&
    treatment.mobileCamera &&
    hasNoCameraOverrides
  ) {
    return treatment.mobileCamera;
  }
  const usesAuthoredMobileCamera =
    viewportWidth > 0 &&
    viewportWidth <= 760 &&
    presentation.treatment === "atlas" &&
    presentation.worldScale === "local" &&
    hasNoCameraOverrides;

  return usesAuthoredMobileCamera
    ? { ...camera, zoom: 15.5, pitch: 62, bearing: -27 }
    : camera;
}

export function getSelectedWorldCamera(
  width: number,
): Pick<WorldCamera, "zoom" | "pitch" | "bearing"> {
  if (width <= 760) {
    return { zoom: 15.7, pitch: 62, bearing: -27 };
  }

  return { zoom: 16.05, pitch: 68, bearing: -26 };
}

export function beaconDisclosureForZoom(zoom: number): "broad" | "near" | "close" {
  if (zoom >= 15.1) return "close";
  if (zoom >= 14.45) return "near";
  return "broad";
}

export function getSelectionPadding(width: number, height: number): SelectionPadding {
  if (width <= 760) {
    return {
      top: Math.round(Math.max(92, height * 0.12)),
      right: 22,
      bottom: Math.round(Math.min(420, Math.max(250, height * 0.48))),
      left: 22,
    };
  }

  return {
    top: 96,
    right: Math.round(Math.min(720, Math.max(440, width * 0.5))),
    bottom: 84,
    left: Math.round(Math.max(72, width * 0.08)),
  };
}

export function cameraDuration(prefersReducedMotion: boolean): number {
  return prefersReducedMotion ? 0 : 680;
}
