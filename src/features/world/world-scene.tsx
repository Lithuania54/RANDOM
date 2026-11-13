"use client";

import dynamic from "next/dynamic";
import { useState } from "react";

import type { LensId } from "@/features/discoveries/discovery";
import type { BeaconVariant } from "@/features/world/beacon";
import type { WorldDiscovery } from "@/features/world/world-discovery";
import { MapboxFallback } from "@/features/world/mapbox-fallback";
import {
  DEFAULT_WORLD_PRESENTATION,
  type WorldPresentation,
} from "@/features/world/mapbox-spatial-model";
import { MapboxStudyControls } from "@/features/world/mapbox-study-controls";

const MapboxSpatialSurface = dynamic(
  () =>
    import("@/features/world/mapbox-spatial-surface").then(
      (module) => module.MapboxSpatialSurface,
    ),
  {
    ssr: false,
    loading: () => <MapboxFallback status="loading" />,
  },
);

interface WorldSceneProps {
  discoveries: WorldDiscovery[];
  selectedId: string | null;
  activeDiscoveryId?: string | null;
  activeLens: LensId;
  recenterToken: number;
  onSelect: (id: string, origin?: HTMLElement) => void;
  onOpenList: () => void;
  onLocationState: (message: string) => void;
  showStudyControls?: boolean;
  showDiagnostics?: boolean;
  initialPresentation?: WorldPresentation;
  presentation?: WorldPresentation;
  beaconVariant?: BeaconVariant;
  journeyStopIds?: readonly string[];
  nextJourneyStopId?: string | null;
  eventDiscoveryId?: string | null;
  journeyPathCoordinates?: readonly (readonly [number, number])[] | null;
  visitedIds?: readonly string[];
  prominentDiscoveryIds?: readonly string[];
}

export function WorldScene({
  activeLens,
  showStudyControls = false,
  showDiagnostics = false,
  initialPresentation,
  presentation: controlledPresentation,
  beaconVariant,
  ...props
}: WorldSceneProps) {
  const [studyPresentation, setStudyPresentation] = useState<WorldPresentation>(() => ({
    ...(initialPresentation ?? DEFAULT_WORLD_PRESENTATION),
    lens: activeLens,
  }));
  const presentation = controlledPresentation ?? studyPresentation;
  const activePresentation =
    presentation.lens === activeLens ? presentation : { ...presentation, lens: activeLens };

  return (
    <section className="world-scene" aria-label="Vilnius discovery world">
      <MapboxSpatialSurface
        {...props}
        accessToken={process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN}
        presentation={activePresentation}
        showDiagnostics={showDiagnostics}
        beaconVariant={beaconVariant}
      />
      {showStudyControls ? (
        <MapboxStudyControls
          presentation={activePresentation}
          onChange={setStudyPresentation}
        />
      ) : null}
    </section>
  );
}
