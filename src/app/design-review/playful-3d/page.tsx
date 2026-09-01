import { notFound } from "next/navigation";

import { verifiedVilniusDiscoveries } from "@/data/seed/vilnius-discoveries";
import {
  Playful3DReview,
  type Playful3DMode,
} from "@/features/design-review/playful-3d-review";
import { rankMockDiscoveries } from "@/features/recommendations/mock-ranking";
import {
  PLAYFUL_3D_TREATMENTS,
  type MapLightPreset,
  type Playful3DTreatmentId,
} from "@/features/world/mapbox-spatial-model";

interface Playful3DPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

const modes: Playful3DMode[] = ["explore", "journey", "selected", "event", "lighting"];
const lights: MapLightPreset[] = ["dawn", "day", "dusk", "night"];
const requiredDiscoveryIds = ["vno-004", "vno-002", "vno-010", "vno-011", "vno-006"];

function firstValue(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function Playful3DPage({ searchParams }: Playful3DPageProps) {
  if (process.env.NODE_ENV === "production") notFound();

  const params = await searchParams;
  const treatmentParam = firstValue(params.treatment);
  const modeParam = firstValue(params.mode);
  const lightParam = firstValue(params.light);
  const ranked = rankMockDiscoveries(
    verifiedVilniusDiscoveries,
    "for-you",
    verifiedVilniusDiscoveries.length,
  );
  const required = requiredDiscoveryIds.flatMap((id) => {
    const discovery = ranked.find((item) => item.id === id);
    return discovery ? [discovery] : [];
  });
  const remaining = ranked.filter(
    (discovery) => !requiredDiscoveryIds.includes(discovery.id),
  );
  const discoveries = [...required, ...remaining]
    .slice(0, 7)
    .map((discovery, index) => ({ ...discovery, demoRank: index + 1 }));

  const treatment = PLAYFUL_3D_TREATMENTS.includes(treatmentParam as Playful3DTreatmentId)
    ? (treatmentParam as Playful3DTreatmentId)
    : "bright-pocket";
  const mode = modes.includes(modeParam as Playful3DMode)
    ? (modeParam as Playful3DMode)
    : "explore";
  const light = lights.includes(lightParam as MapLightPreset)
    ? (lightParam as MapLightPreset)
    : "day";

  return (
    <Playful3DReview
      discoveries={discoveries}
      initialTreatment={treatment}
      initialMode={mode}
      initialLight={light}
      showDiagnostics={firstValue(params.debug) === "1"}
      cleanCapture={firstValue(params.clean) === "1"}
    />
  );
}
