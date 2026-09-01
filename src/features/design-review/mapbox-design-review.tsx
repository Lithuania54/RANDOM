"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo } from "react";

import type { Discovery } from "@/features/discoveries/discovery";
import { SelectedDiscovery } from "@/features/discoveries/selected-discovery";
import { rankMockDiscoveries } from "@/features/recommendations/mock-ranking";
import { Beacon } from "@/features/world/beacon";
import {
  DEFAULT_WORLD_PRESENTATION,
  POCKET_WORLD_CAMERA_STUDIES,
  POCKET_WORLD_SCALES,
  WORLD_TREATMENTS,
  type MapLightPreset,
  type MapQualityTier,
  type PocketWorldCameraStudyId,
  type PocketWorldScaleId,
  type WorldTreatmentId,
} from "@/features/world/mapbox-spatial-model";
import { WorldScene } from "@/features/world/world-scene";

interface MapboxDesignReviewProps {
  discoveries: Discovery[];
  clean?: boolean;
  initialLight?: MapLightPreset;
  initialQuality?: MapQualityTier;
  initialScale?: PocketWorldScaleId;
  initialCameraStudy?: PocketWorldCameraStudyId | null;
  initialTerrain?: boolean;
  initialSelected?: boolean;
  initialTreatment?: WorldTreatmentId;
}

const treatmentIds = Object.keys(WORLD_TREATMENTS) as WorldTreatmentId[];
const scaleIds = Object.keys(POCKET_WORLD_SCALES) as PocketWorldScaleId[];
const cameraStudyIds = Object.keys(
  POCKET_WORLD_CAMERA_STUDIES,
) as PocketWorldCameraStudyId[];
const noop = () => undefined;

export function MapboxDesignReview({
  discoveries,
  clean = false,
  initialCameraStudy = null,
  initialLight = "day",
  initialQuality = "high",
  initialScale = "local",
  initialSelected = false,
  initialTerrain = false,
  initialTreatment = "atlas",
}: MapboxDesignReviewProps) {
  const ranked = useMemo(() => rankMockDiscoveries(discoveries, "for-you"), [discoveries]);
  const feature = useMemo(
    () =>
      rankMockDiscoveries(discoveries, "strange", discoveries.length).find(
        (discovery) => discovery.slug === "lukiskes-prison-2",
      ) ?? ranked[0],
    [discoveries, ranked],
  );
  const initialPresentation = {
    ...DEFAULT_WORLD_PRESENTATION,
    treatment: initialTreatment,
    lightPreset: initialLight,
    quality: initialQuality,
    worldScale: initialCameraStudy
      ? POCKET_WORLD_CAMERA_STUDIES[initialCameraStudy].scale
      : initialScale,
    cameraStudy: initialCameraStudy,
    terrainEnabled: initialTerrain,
  };

  if (clean) {
    return (
      <main className="design-review-map-only">
        <WorldScene
          discoveries={ranked}
          selectedId={initialSelected ? feature.id : null}
          activeLens="for-you"
          recenterToken={0}
          onSelect={noop}
          onOpenList={noop}
          onLocationState={noop}
          initialPresentation={initialPresentation}
        />
      </main>
    );
  }

  return (
    <main className="design-review">
      <header className="design-review__header">
        <div>
          <p>Editorial Earth · Stage 3.5</p>
          <h1>Pocket World camera review</h1>
        </div>
        <Link href="/explore">Open Explore ↗</Link>
      </header>

      <section className="design-review__intro">
        <p>
          Contemporary Atlas, Aperture Beacons, Editorial Folio, the warm neutral interface,
          typography, and photography are the approved working direction. This refinement
          asks one narrower question: at what scale does Vilnius become a small physical,
          living world rather than a conventional map?
        </p>
        <div className="design-review__palette" aria-label="Editorial Earth palette">
          {[
            ["Warm white", "#f7f4ed"],
            ["Charcoal", "#20221f"],
            ["Stone", "#cbc8c0"],
            ["Forest", "#234e3f"],
            ["Cobalt", "#265ec8"],
            ["Vermilion", "#d94a2f"],
          ].map(([name, value]) => (
            <span key={value} style={{ "--swatch": value } as React.CSSProperties}>
              {name} <small>{value}</small>
            </span>
          ))}
        </div>
      </section>

      <section className="design-review__study" aria-labelledby="scale-review-title">
        <div className="design-review__section-heading">
          <p>01 / Scale and camera</p>
          <h2 id="scale-review-title">City → district → local Pocket World</h2>
        </div>
        <div className="design-review__scales">
          {scaleIds.map((id) => {
            const scale = POCKET_WORLD_SCALES[id];
            return (
              <article key={id} data-recommended={id === "local" || undefined}>
                <span>≈ {scale.approximateRadiusKm} km field</span>
                <h3>{scale.label}</h3>
                <p>{scale.intent}</p>
                <small>
                  z{scale.camera.zoom} · p{scale.camera.pitch}° · b{scale.camera.bearing}°
                </small>
              </article>
            );
          })}
        </div>
        <div
          className="design-review__camera-grid"
          aria-label="Pocket World camera studies"
        >
          {cameraStudyIds.map((id) => {
            const study = POCKET_WORLD_CAMERA_STUDIES[id];
            return (
              <article key={id} data-recommended={id === "local-model" || undefined}>
                <span>{study.scale}</span>
                <h3>{study.label}</h3>
                <p>{study.question}</p>
                <small>
                  z{study.camera.zoom} · p{study.camera.pitch}° · b{study.camera.bearing}°
                </small>
              </article>
            );
          })}
        </div>
        <p className="design-review__finding">
          Working winner: <strong>Local model</strong> at z15.25 / p67° / b−32°. It is the
          first scale where building mass, trees, and Beacon depth read as a place-sized
          model while roughly 1–2 km of discovery context remains useful. Terrain is off by
          default; central Vilnius gains little legibility from even restrained elevation.
        </p>
      </section>

      <section className="design-review__map-section" aria-labelledby="map-review-title">
        <div className="design-review__section-heading">
          <p>02 / Live Pocket World</p>
          <h2 id="map-review-title">One persistent Vilnius model</h2>
        </div>
        <div className="design-review__map">
          <WorldScene
            discoveries={ranked}
            selectedId={null}
            activeLens="for-you"
            recenterToken={0}
            onSelect={noop}
            onOpenList={noop}
            onLocationState={noop}
            showStudyControls
            showDiagnostics
            initialPresentation={initialPresentation}
          />
        </div>
        <div className="design-review__treatments">
          {treatmentIds.map((id) => {
            const treatment = WORLD_TREATMENTS[id];
            return (
              <article key={id} data-recommended={id === "atlas"}>
                <span>
                  {treatment.studyLabel}
                  {id === "atlas" ? " · recommended" : ""}
                </span>
                <h3>{treatment.name}</h3>
                <p>{treatment.intent}</p>
              </article>
            );
          })}
        </div>
      </section>

      <section className="design-review__study" aria-labelledby="beacon-review-title">
        <div className="design-review__section-heading">
          <p>03 / Beacon alternatives</p>
          <h2 id="beacon-review-title">Aperture, orbit, quiet ring</h2>
        </div>
        <div className="design-review__beacons">
          {(["aperture", "orbit", "quiet"] as const).map((variant, index) => (
            <article key={variant}>
              <div className="design-review__beacon-stage">
                <Beacon
                  discovery={ranked[index]}
                  state={index === 0 ? "selected" : index === 1 ? "community" : "high"}
                  variant={variant}
                  position={{ xPercent: 50, yPercent: 50 }}
                  onSelect={noop}
                />
              </div>
              <h3>{variant}</h3>
              <p>
                {variant === "aperture"
                  ? "Recommended: clearest selected state and most ownable silhouette."
                  : variant === "orbit"
                    ? "Expressive for community and temporal states; use selectively."
                    : "Lowest-noise fallback for dense or reduced-detail views."}
              </p>
            </article>
          ))}
        </div>
      </section>

      <section className="design-review__study" aria-labelledby="selection-review-title">
        <div className="design-review__section-heading">
          <p>04 / Selected-place alternatives</p>
          <h2 id="selection-review-title">Photography leads, map remains</h2>
        </div>
        <div className="design-review__selected-options">
          <article>
            <header>
              <span>A</span>
              <h3>Editorial folio — recommended</h3>
            </header>
            <div className="design-review__selected-stage">
              <SelectedDiscovery
                discovery={feature}
                saved={false}
                notice=""
                layout="folio"
                onClose={noop}
                onSave={noop}
                onRoute={noop}
                onPrevious={noop}
                onNext={noop}
              />
            </div>
          </article>
          <article>
            <header>
              <span>B</span>
              <h3>Split field note</h3>
            </header>
            <div className="design-review__selected-stage">
              <SelectedDiscovery
                discovery={feature}
                saved={false}
                notice=""
                layout="split"
                onClose={noop}
                onSave={noop}
                onRoute={noop}
                onPrevious={noop}
                onNext={noop}
              />
            </div>
          </article>
        </div>
      </section>

      <section className="design-review__study" aria-labelledby="mobile-review-title">
        <div className="design-review__section-heading">
          <p>05 / Mobile compositions</p>
          <h2 id="mobile-review-title">390 × 844, designed independently</h2>
        </div>
        <div className="design-review__mobile-options">
          <article className="design-review__phone">
            <div className="design-review__phone-world">
              <span>Near / Elsewhere</span>
              <strong>Vilnius</strong>
              <i className="design-review__phone-beacon" />
              <div className="design-review__phone-card">
                <Image
                  src="/images/editorial-earth/bernardine-garden.jpg"
                  alt=""
                  fill
                  sizes="116px"
                />
                <p>
                  Bernardine Garden <small>13 min · free</small>
                </p>
              </div>
            </div>
            <h3>Explore</h3>
          </article>
          <article className="design-review__phone">
            <div className="design-review__phone-selected">
              <Image
                src="/images/editorial-earth/lukiskes-prison.jpg"
                alt=""
                fill
                sizes="330px"
              />
              <div>
                <span>Lukiškės · culture</span>
                <strong>Lukiškės Prison 2.0</strong>
                <p>A former prison, now a layered cultural setting.</p>
              </div>
            </div>
            <h3>Selected place</h3>
          </article>
        </div>
      </section>

      <section className="design-review__study" aria-labelledby="score-review-title">
        <div className="design-review__section-heading">
          <p>06 / Critical self-review</p>
          <h2 id="score-review-title">The atlas wins, with conditions</h2>
        </div>
        <div className="design-review__critique">
          <p>
            Contemporary Atlas is the strongest total system: it keeps enough geographic
            context for orientation, gives the cobalt Beacon a distinct role, and remains
            compatible with both warm-white editorial panels and dusk. The product owner has
            provisionally approved this treatment and Aperture/Editorial Folio as the
            working system; the Pocket World camera remains a Stage 3.5 proposal pending
            review.
          </p>
          <ul>
            <li>
              Mapbox Standard still controls land-use green and road styling; a later custom
              style may be needed if the palette must become more ownable.
            </li>
            <li>
              Open Gallery and Glass Quarter still use clearly marked Vilnius photo studies;
              place-specific licensed photography is a content gate.
            </li>
            <li>
              The mobile selected view intentionally scrolls inside its sheet; content
              density should be revisited with real operating-hours and routing data.
            </li>
          </ul>
        </div>
        <div className="design-review__score-wrap">
          <table className="design-review__scores">
            <thead>
              <tr>
                <th>Treatment</th>
                <th>Soph.</th>
                <th>Natural</th>
                <th>Distinct</th>
                <th>Fit</th>
                <th>Read.</th>
                <th>Photo</th>
                <th>Beacon</th>
                <th>Desk.</th>
                <th>Mobile</th>
                <th>Day/night</th>
                <th>Perf.</th>
                <th>Not AI</th>
              </tr>
            </thead>
            <tbody>
              {[
                ["A · Natural Editorial", 8, 9, 6, 8, 8, 8, 7, 8, 8, 8, 8, 8],
                ["B · Monochrome Earth", 9, 6, 8, 7, 6, 10, 9, 8, 8, 7, 9, 9],
                ["C · Soft Realistic", 7, 9, 7, 8, 7, 7, 7, 7, 6, 8, 6, 7],
                ["D · Contemporary Atlas", 9, 8, 9, 9, 9, 9, 9, 9, 9, 9, 8, 9],
              ].map(([name, ...scores]) => (
                <tr key={name} data-recommended={String(name).startsWith("D") || undefined}>
                  <th>{name}</th>
                  {scores.map((score, index) => (
                    <td key={`${name}-${index}`}>{score}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="design-review__score-note">
          Scores are a design self-review on a 1–10 scale; for “Not AI,” 10 is best.
        </p>
      </section>
    </main>
  );
}
