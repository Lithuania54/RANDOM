import { notFound } from "next/navigation";

import { verifiedVilniusDiscoveries } from "@/data/seed/vilnius-discoveries";
import { MapboxDesignReview } from "@/features/design-review/mapbox-design-review";
import {
  POCKET_WORLD_CAMERA_STUDIES,
  POCKET_WORLD_SCALES,
  WORLD_TREATMENTS,
  type MapLightPreset,
  type MapQualityTier,
  type PocketWorldCameraStudyId,
  type PocketWorldScaleId,
  type WorldTreatmentId,
} from "@/features/world/mapbox-spatial-model";

interface MapboxDesignReviewPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function firstValue(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function MapboxDesignReviewPage({
  searchParams,
}: MapboxDesignReviewPageProps) {
  if (process.env.NODE_ENV === "production") notFound();

  const params = await searchParams;
  const treatmentParam = firstValue(params.treatment);
  const lightParam = firstValue(params.light);
  const initialTreatment: WorldTreatmentId =
    treatmentParam && treatmentParam in WORLD_TREATMENTS
      ? (treatmentParam as WorldTreatmentId)
      : "atlas";
  const initialLight: MapLightPreset = ["dawn", "day", "dusk", "night"].includes(
    lightParam ?? "",
  )
    ? (lightParam as MapLightPreset)
    : "day";
  const qualityParam = firstValue(params.quality);
  const initialQuality: MapQualityTier = ["high", "medium", "low"].includes(
    qualityParam ?? "",
  )
    ? (qualityParam as MapQualityTier)
    : "high";
  const scaleParam = firstValue(params.scale);
  const initialScale: PocketWorldScaleId =
    scaleParam && scaleParam in POCKET_WORLD_SCALES
      ? (scaleParam as PocketWorldScaleId)
      : "local";
  const studyParam = firstValue(params.study);
  const initialCameraStudy: PocketWorldCameraStudyId | null =
    studyParam && studyParam in POCKET_WORLD_CAMERA_STUDIES
      ? (studyParam as PocketWorldCameraStudyId)
      : null;

  return (
    <MapboxDesignReview
      discoveries={verifiedVilniusDiscoveries}
      clean={firstValue(params.clean) === "1"}
      initialTreatment={initialTreatment}
      initialLight={initialLight}
      initialQuality={initialQuality}
      initialScale={initialScale}
      initialCameraStudy={initialCameraStudy}
      initialTerrain={firstValue(params.terrain) === "1"}
      initialSelected={firstValue(params.selected) === "1"}
    />
  );
}
