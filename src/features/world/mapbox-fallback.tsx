import Image from "next/image";

import type { MapSurfaceStatus } from "@/features/world/mapbox-spatial-model";

interface MapboxFallbackProps {
  status: Exclude<MapSurfaceStatus, "ready">;
  onOpenList?: () => void;
}

const fallbackCopy: Record<
  Exclude<MapSurfaceStatus, "ready">,
  { eyebrow: string; title: string; explanation: string }
> = {
  loading: {
    eyebrow: "Vilnius",
    title: "Preparing Vilnius.",
    explanation: "The semantic discovery route remains available while the map loads.",
  },
  "token-missing": {
    eyebrow: "Map unavailable",
    title: "The mapped world is unavailable.",
    explanation: "The map is temporarily unavailable. The same places remain in the index.",
  },
  "webgl-unsupported": {
    eyebrow: "Map unavailable",
    title: "This device cannot draw the mapped world.",
    explanation: "Use the same ranked discoveries in the keyboard-first field-notes view.",
  },
  error: {
    eyebrow: "Map interrupted",
    title: "Vilnius could not be rendered.",
    explanation: "The list, lenses, provenance, and selection flow are still available.",
  },
};

export function MapboxFallback({ status, onOpenList }: MapboxFallbackProps) {
  const copy = fallbackCopy[status];

  return (
    <div
      className="mapbox-fallback"
      role={status === "error" ? "alert" : "status"}
      aria-live="polite"
      data-map-status={status}
    >
      <div className="mapbox-fallback__field" aria-hidden="true">
        <Image
          src="/images/editorial-earth/bernardine-garden.jpg"
          alt=""
          fill
          sizes="(max-width: 760px) 100vw, 48vw"
          quality={62}
          loading="eager"
        />
        <i />
        <i />
        <i />
      </div>
      <div className="mapbox-fallback__copy">
        <p>{copy.eyebrow}</p>
        <strong>{copy.title}</strong>
        <span>{copy.explanation}</span>
        {onOpenList ? (
          <button type="button" onClick={onOpenList}>
            Open the index
          </button>
        ) : null}
      </div>
    </div>
  );
}
