import {
  POCKET_WORLD_CAMERA_STUDIES,
  POCKET_WORLD_SCALES,
  resolveWorldCamera,
  WORLD_TREATMENTS,
  type MapLightPreset,
  type MapQualityTier,
  type PocketWorldCameraStudyId,
  type PocketWorldScaleId,
  type WorldPresentation,
  type WorldTreatmentId,
} from "@/features/world/mapbox-spatial-model";

interface MapboxStudyControlsProps {
  presentation: WorldPresentation;
  onChange: (presentation: WorldPresentation) => void;
}

const treatmentIds = Object.keys(WORLD_TREATMENTS) as WorldTreatmentId[];
const scaleIds = Object.keys(POCKET_WORLD_SCALES) as PocketWorldScaleId[];
const cameraStudyIds = Object.keys(
  POCKET_WORLD_CAMERA_STUDIES,
) as PocketWorldCameraStudyId[];
const lightPresets: MapLightPreset[] = ["dawn", "day", "dusk", "night"];
const qualityTiers: MapQualityTier[] = ["high", "medium", "low"];

export function MapboxStudyControls({ presentation, onChange }: MapboxStudyControlsProps) {
  const camera = resolveWorldCamera(presentation);

  function update(patch: Partial<WorldPresentation>) {
    onChange({ ...presentation, ...patch });
  }

  return (
    <details className="map-study-lab" open>
      <summary>
        Pocket World study <span>8 cameras</span>
      </summary>
      <div className="map-study-lab__panel">
        <fieldset>
          <legend>Scale</legend>
          {scaleIds.map((id) => {
            const scale = POCKET_WORLD_SCALES[id];
            return (
              <label key={id} title={scale.intent}>
                <input
                  type="radio"
                  name="world-scale"
                  value={id}
                  checked={
                    presentation.worldScale === id && presentation.cameraStudy === null
                  }
                  onChange={() =>
                    update({
                      worldScale: id,
                      cameraStudy: null,
                      zoomOverride: null,
                      pitchOverride: null,
                      bearingOverride: null,
                    })
                  }
                />
                <span>{scale.approximateRadiusKm} km</span> {scale.label}
              </label>
            );
          })}
        </fieldset>

        <label>
          Camera candidate
          <select
            aria-label="Pocket World camera candidate"
            value={presentation.cameraStudy ?? "scale"}
            onChange={(event) => {
              const cameraStudy =
                event.target.value === "scale"
                  ? null
                  : (event.target.value as PocketWorldCameraStudyId);
              update({
                cameraStudy,
                worldScale: cameraStudy
                  ? POCKET_WORLD_CAMERA_STUDIES[cameraStudy].scale
                  : presentation.worldScale,
                zoomOverride: null,
                pitchOverride: null,
                bearingOverride: null,
              });
            }}
          >
            <option value="scale">Scale default</option>
            {cameraStudyIds.map((id) => {
              const study = POCKET_WORLD_CAMERA_STUDIES[id];
              return (
                <option key={id} value={id}>
                  {study.label} · z{study.camera.zoom} / p{study.camera.pitch} / b
                  {study.camera.bearing}
                </option>
              );
            })}
          </select>
        </label>

        <p className="map-study-lab__readout" aria-live="polite">
          {presentation.worldScale.toUpperCase()} · z{camera.zoom.toFixed(2)} · p
          {camera.pitch}° · b{camera.bearing}°
        </p>

        <label>
          Light
          <select
            aria-label="Map light preset"
            value={presentation.lightPreset}
            onChange={(event) =>
              update({ lightPreset: event.target.value as MapLightPreset })
            }
          >
            {lightPresets.map((preset) => (
              <option key={preset} value={preset}>
                {preset}
              </option>
            ))}
          </select>
        </label>

        <div className="map-study-lab__camera">
          <label>
            Zoom
            <select
              aria-label="Map zoom"
              value={presentation.zoomOverride ?? "camera"}
              onChange={(event) =>
                update({
                  zoomOverride:
                    event.target.value === "camera" ? null : Number(event.target.value),
                })
              }
            >
              <option value="camera">Camera</option>
              {[14, 14.5, 15, 15.5, 16].map((zoom) => (
                <option key={zoom} value={zoom}>
                  {zoom}
                </option>
              ))}
            </select>
          </label>
          <label>
            Pitch
            <select
              aria-label="Map pitch"
              value={presentation.pitchOverride ?? "camera"}
              onChange={(event) =>
                update({
                  pitchOverride:
                    event.target.value === "camera" ? null : Number(event.target.value),
                })
              }
            >
              <option value="camera">Camera</option>
              {[45, 50, 55, 60, 65, 70, 75].map((pitch) => (
                <option key={pitch} value={pitch}>
                  {pitch}°
                </option>
              ))}
            </select>
          </label>
          <label>
            Bearing
            <select
              aria-label="Map bearing"
              value={presentation.bearingOverride ?? "camera"}
              onChange={(event) =>
                update({
                  bearingOverride:
                    event.target.value === "camera" ? null : Number(event.target.value),
                })
              }
            >
              <option value="camera">Camera</option>
              {[-48, -32, -24, -12, 0, 24, 42].map((bearing) => (
                <option key={bearing} value={bearing}>
                  {bearing}°
                </option>
              ))}
            </select>
          </label>
        </div>

        <label>
          Quality
          <select
            aria-label="Map quality tier"
            value={presentation.quality}
            onChange={(event) => update({ quality: event.target.value as MapQualityTier })}
          >
            {qualityTiers.map((tier) => (
              <option key={tier} value={tier}>
                {tier}
              </option>
            ))}
          </select>
        </label>

        <label className="map-study-lab__toggle">
          <input
            type="checkbox"
            checked={presentation.show3d}
            onChange={(event) => update({ show3d: event.target.checked })}
          />
          3D buildings, landmarks, trees, and facades
        </label>

        <label className="map-study-lab__toggle">
          <input
            type="checkbox"
            checked={presentation.terrainEnabled}
            disabled={!presentation.show3d || presentation.quality !== "high"}
            onChange={(event) => update({ terrainEnabled: event.target.checked })}
          />
          Restrained terrain study (0.3×)
        </label>

        <fieldset>
          <legend>Approved visual treatment</legend>
          {treatmentIds.map((id) => {
            const treatment = WORLD_TREATMENTS[id];
            return (
              <label key={id} title={treatment.intent}>
                <input
                  type="radio"
                  name="world-treatment"
                  value={id}
                  checked={presentation.treatment === id}
                  onChange={() => update({ treatment: id })}
                />
                <span>{treatment.studyLabel}</span> {treatment.name}
              </label>
            );
          })}
        </fieldset>
      </div>
    </details>
  );
}
