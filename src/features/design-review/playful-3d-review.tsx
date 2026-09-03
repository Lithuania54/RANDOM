"use client";

import Image from "next/image";
import { useMemo, useState } from "react";

import { getDiscoveryMedia } from "@/features/discoveries/discovery-media";
import type { RankedDiscoveryView } from "@/features/recommendations/ranking-contract";
import { WorldScene } from "@/features/world/world-scene";
import {
  DEFAULT_WORLD_PRESENTATION,
  PLAYFUL_3D_TREATMENTS,
  WORLD_TREATMENTS,
  type MapLightPreset,
  type Playful3DTreatmentId,
  type WorldPresentation,
} from "@/features/world/mapbox-spatial-model";

import styles from "./playful-3d-review.module.css";

export type Playful3DMode = "explore" | "journey" | "selected" | "event" | "lighting";

interface Playful3DReviewProps {
  discoveries: RankedDiscoveryView[];
  initialTreatment: Playful3DTreatmentId;
  initialMode: Playful3DMode;
  initialLight: MapLightPreset;
  showDiagnostics: boolean;
  cleanCapture: boolean;
}

const journeyStopIds = ["vno-004", "vno-002", "vno-010", "vno-011"] as const;
const visitedJourneyStopIds = [journeyStopIds[0]] as const;

const treatmentNotes: Record<
  Playful3DTreatmentId,
  { short: string; recommendation: string }
> = {
  "bright-pocket": {
    short: "Cream ground · blue water · quiet buildings · tomato journey",
    recommendation: "Recommended merge foundation",
  },
  "printed-pocket": {
    short: "Stone inks · pastel water · mineral shade · purple signal",
    recommendation: "Best geographic restraint",
  },
  "street-pocket": {
    short: "Neutral mass · poster accents · pink and tomato moments",
    recommendation: "Most expressive secondary study",
  },
};

const eventStudies = [
  {
    id: "after-rain",
    hostId: "vno-004",
    index: "E-01",
    title: "After Rain",
    descriptor: "open-studio poster study",
    color: "tomato",
  },
  {
    id: "river-light",
    hostId: "vno-011",
    index: "E-02",
    title: "River Light",
    descriptor: "garden listening poster study",
    color: "purple",
  },
  {
    id: "open-walls",
    hostId: "vno-006",
    index: "E-03",
    title: "Open Walls",
    descriptor: "late gallery poster study",
    color: "pink",
  },
] as const;

const modeLabels: Array<{ id: Playful3DMode; label: string }> = [
  { id: "explore", label: "Explore" },
  { id: "journey", label: "Journey" },
  { id: "selected", label: "Selected" },
  { id: "event", label: "Event" },
  { id: "lighting", label: "Light" },
];

const scoreRows = [
  ["Playful without childishness", 9, 7, 10],
  ["3D world quality", 9, 9, 9],
  ["Geographic readability", 9, 10, 8],
  ["Brand distinctiveness", 10, 8, 9],
  ["Beacon clarity", 9, 9, 9],
  ["Route / journey compatibility", 10, 9, 9],
  ["Event poster compatibility", 9, 8, 10],
  ["Day / night adaptability", 9, 9, 8],
  ["Mobile composition", 9, 8, 8],
  ["Performance confidence", 8, 8, 8],
  ["Avoids ordinary map UI", 10, 9, 10],
  ["Avoids AI-generated visual language", 10, 10, 10],
] as const;

function JourneyPreview() {
  return (
    <svg viewBox="0 0 310 92" className={styles.journeyPreview} aria-hidden="true">
      <path className={styles.previewCasing} d="M8 70 C65 8 96 81 153 42 S240 12 302 54" />
      <path className={styles.previewLine} d="M8 70 C65 8 96 81 153 42 S240 12 302 54" />
      {[8, 104, 205, 302].map((x, index) => (
        <g key={x} transform={`translate(${x} ${index % 2 ? 45 : 62})`}>
          <circle r="13" />
          <text textAnchor="middle" dominantBaseline="central">
            {index + 1}
          </text>
        </g>
      ))}
    </svg>
  );
}

function SelectedPanel({ discovery }: { discovery: RankedDiscoveryView }) {
  const media = getDiscoveryMedia(discovery);

  return (
    <aside
      className={styles.selectedPanel}
      aria-label={`Selected place: ${discovery.name}`}
    >
      <div className={styles.selectedPhoto}>
        <Image
          src={media.src}
          alt={media.alt}
          fill
          priority
          sizes="(max-width: 760px) 100vw, 55vw"
          style={{ objectFit: "cover", objectPosition: media.objectPosition }}
        />
        <span>{media.exactPlace ? "EXACT PLACE PHOTO" : "VILNIUS PHOTO STUDY"}</span>
      </div>
      <div className={styles.selectedCopy}>
        <p>FOUND · JOURNEY STOP 02</p>
        <h1>{discovery.name}</h1>
        <strong>{discovery.reasons[0]}</strong>
        <p>{discovery.editorialSentence}</p>
        <dl>
          <div>
            <dt>Address</dt>
            <dd>{discovery.officialAddress}</dd>
          </div>
          <div>
            <dt>Source</dt>
            <dd>
              <a href={discovery.sourceUrl} target="_blank" rel="noreferrer">
                Verified official reference ↗
              </a>
            </dd>
          </div>
          <div>
            <dt>Onward</dt>
            <dd>Stop 03 · Užupis Art Incubator</dd>
          </div>
        </dl>
      </div>
      <span className={styles.foundStamp}>FOUND</span>
    </aside>
  );
}

function EventPanel({
  activeIndex,
  discoveries,
  onSelect,
}: {
  activeIndex: number;
  discoveries: RankedDiscoveryView[];
  onSelect: (index: number) => void;
}) {
  const active = eventStudies[activeIndex];
  const host = discoveries.find((discovery) => discovery.id === active.hostId);

  return (
    <aside className={styles.eventPanel} aria-label="Fictional event-to-map study">
      <p className={styles.fictionWarning}>FICTIONAL UI SPECIMENS · NOT LIVE EVENTS</p>
      <div className={styles.eventPosters}>
        {eventStudies.map((event, index) => (
          <button
            key={event.id}
            type="button"
            data-color={event.color}
            aria-pressed={index === activeIndex}
            onClick={() => onSelect(index)}
          >
            <span>{event.index}</span>
            <strong>{event.title}</strong>
            <small>{event.descriptor}</small>
          </button>
        ))}
      </div>
      <div className={styles.eventLocation}>
        <span>POSTER → VERIFIED MAP HOST</span>
        <strong>{host?.name}</strong>
        <small>{host?.officialAddress}</small>
        <p>
          Selecting a poster reframes the same 3D scene; the square event Beacon keeps the
          poster identity at the host coordinate.
        </p>
      </div>
    </aside>
  );
}

export function Playful3DReview({
  discoveries,
  initialTreatment,
  initialMode,
  initialLight,
  showDiagnostics,
  cleanCapture,
}: Playful3DReviewProps) {
  const [treatment, setTreatment] = useState<Playful3DTreatmentId>(initialTreatment);
  const [mode, setMode] = useState<Playful3DMode>(initialMode);
  const [light, setLight] = useState<MapLightPreset>(initialLight);
  const [activeEventIndex, setActiveEventIndex] = useState(0);
  const [selectedId, setSelectedId] = useState("vno-002");
  const [recenterToken, setRecenterToken] = useState(0);
  const [locationMessage, setLocationMessage] = useState("");
  const activeEvent = eventStudies[activeEventIndex];
  const focusedId =
    mode === "event" ? activeEvent.hostId : mode === "selected" ? selectedId : null;
  const selectedDiscovery =
    discoveries.find((discovery) => discovery.id === focusedId) ?? discoveries[0];
  const routeVisible = mode === "journey" || mode === "selected" || mode === "event";
  const presentation = useMemo<WorldPresentation>(
    () => ({
      ...DEFAULT_WORLD_PRESENTATION,
      treatment,
      lightPreset: light,
      quality: "high",
      show3d: true,
      terrainEnabled: false,
      worldScale: "local",
      cameraStudy: null,
      lens: "for-you",
    }),
    [light, treatment],
  );
  const activeTreatment = WORLD_TREATMENTS[treatment];

  const handleMapSelect = (id: string) => {
    setSelectedId(id);
    setMode("selected");
  };

  return (
    <main
      className={styles.review}
      data-review-mode={mode}
      data-light={light}
      data-clean-capture={cleanCapture ? "true" : "false"}
    >
      <section className={styles.mapStage} aria-label="Journey Playground 3D map review">
        <WorldScene
          discoveries={discoveries}
          selectedId={focusedId}
          activeLens="for-you"
          recenterToken={recenterToken}
          onSelect={handleMapSelect}
          onOpenList={() => undefined}
          onLocationState={setLocationMessage}
          presentation={presentation}
          beaconVariant="route-stop"
          journeyStopIds={routeVisible ? journeyStopIds : undefined}
          visitedIds={routeVisible ? visitedJourneyStopIds : undefined}
          eventDiscoveryId={mode === "event" ? activeEvent.hostId : null}
          showDiagnostics={showDiagnostics}
        />

        <header className={styles.chrome}>
          <div>
            <strong>Near / Elsewhere</strong>
            <span>
              {cleanCapture
                ? "7 VERIFIED DISCOVERIES · VILNIUS"
                : "Stage 3.8 · 3D Pocket World"}
            </span>
          </div>
          {cleanCapture ? null : (
            <nav aria-label="Review state">
              {modeLabels.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={mode === item.id}
                  onClick={() => setMode(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </nav>
          )}
        </header>

        {cleanCapture ? null : (
          <div className={styles.treatmentControls} aria-label="3D treatment">
            {PLAYFUL_3D_TREATMENTS.map((id) => (
              <button
                key={id}
                type="button"
                aria-pressed={treatment === id}
                onClick={() => setTreatment(id)}
              >
                <i data-treatment={id} />
                <span>{WORLD_TREATMENTS[id].studyLabel}</span>
                <strong>{WORLD_TREATMENTS[id].name}</strong>
              </button>
            ))}
          </div>
        )}

        {mode === "explore" ? (
          <section className={styles.exploreCard}>
            <p>ROAD TRIP SCRAPBOOK → PHYSICAL CITY</p>
            <h1>
              LET VILNIUS
              <em> DRAW THE LINE.</em>
            </h1>
            <span>{treatmentNotes[treatment].short}</span>
            <JourneyPreview />
            <button type="button" onClick={() => setMode("journey")}>
              Enter this journey on the city →
            </button>
          </section>
        ) : null}

        {mode === "journey" ? (
          <section className={styles.journeyCard}>
            <p>GEOGRAPHIC JOURNEY · NOT TURN-BY-TURN NAVIGATION</p>
            <strong>Four audited stops. One real coordinate line.</strong>
            <ol>
              {journeyStopIds.map((id) => {
                const discovery = discoveries.find((item) => item.id === id);
                return <li key={id}>{discovery?.name}</li>;
              })}
            </ol>
          </section>
        ) : null}

        {mode === "selected" ? <SelectedPanel discovery={selectedDiscovery} /> : null}
        {mode === "event" ? (
          <EventPanel
            activeIndex={activeEventIndex}
            discoveries={discoveries}
            onSelect={setActiveEventIndex}
          />
        ) : null}

        {mode === "lighting" ? (
          <section className={styles.lightingCard}>
            <p>DYNAMIC STANDARD LIGHTING</p>
            <h1>One miniature world. Three useful atmospheres.</h1>
            <div>
              {(["day", "dawn", "dusk", "night"] as const).map((preset) => (
                <button
                  key={preset}
                  type="button"
                  aria-pressed={light === preset}
                  onClick={() => setLight(preset)}
                >
                  <i data-light={preset} />
                  {preset === "dawn" ? "golden" : preset}
                </button>
              ))}
            </div>
            <span>
              Day is the default. Golden (Standard dawn), dusk, and night change light,
              shadows, fog, and color temperature without replacing the basemap.
            </span>
          </section>
        ) : null}

        {cleanCapture ? null : (
          <div className={styles.mapFacts}>
            <span>{activeTreatment.name}</span>
            <strong>
              z{activeTreatment.camera.zoom} · p{activeTreatment.camera.pitch} · b
              {activeTreatment.camera.bearing}°
            </strong>
            <small>3D buildings · trees · landmarks · facades · terrain off</small>
          </div>
        )}

        <button
          type="button"
          className={styles.locateButton}
          onClick={() => setRecenterToken((value) => value + 1)}
        >
          Locate me
        </button>
        <p className={styles.statusMessage} role="status" aria-live="polite">
          {locationMessage}
        </p>
      </section>

      <section className={styles.reviewEvidence} aria-labelledby="assessment-title">
        <header>
          <p>STAGE 3.8 ASSESSMENT</p>
          <h2 id="assessment-title">Three 3D treatments. One recommendation.</h2>
          <span>
            Bright Pocket is the recommended merge: the clearest Journey Playground
            character with a physically legible city beneath it.
          </span>
        </header>

        <div className={styles.settingsGrid}>
          {PLAYFUL_3D_TREATMENTS.map((id) => {
            const item = WORLD_TREATMENTS[id];
            return (
              <article key={id} data-recommended={id === "bright-pocket"}>
                <span>{item.studyLabel}</span>
                <h3>{item.name}</h3>
                <p>{item.intent}</p>
                <dl>
                  <div>
                    <dt>Desktop</dt>
                    <dd>
                      z{item.camera.zoom} / p{item.camera.pitch} / b{item.camera.bearing}°
                    </dd>
                  </div>
                  <div>
                    <dt>Mobile</dt>
                    <dd>
                      z{item.mobileCamera?.zoom} / p{item.mobileCamera?.pitch} / b
                      {item.mobileCamera?.bearing}°
                    </dd>
                  </div>
                </dl>
                <strong>{treatmentNotes[id].recommendation}</strong>
              </article>
            );
          })}
        </div>

        <div className={styles.scoreWrap}>
          <table>
            <caption>Prototype review scores · 10 is strongest</caption>
            <thead>
              <tr>
                <th>Criterion</th>
                <th>Bright</th>
                <th>Printed</th>
                <th>Street</th>
              </tr>
            </thead>
            <tbody>
              {scoreRows.map(([criterion, bright, printed, street]) => (
                <tr key={criterion}>
                  <th>{criterion}</th>
                  <td>{bright}</td>
                  <td>{printed}</td>
                  <td>{street}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <footer>
          <p>
            Building selection uses Mapbox Standard’s rendered <code>buildings</code>
            featureset only when the selected coordinate resolves to a visible 3D building.
            Landmark models and unmatched coordinates remain Beacon-only; no fake footprint
            is drawn.
          </p>
          <p>
            The tomato route joins exact audited stop coordinates as an authored story
            connector. It is not a claim about walkability, street routing, or travel time.
          </p>
        </footer>
      </section>
    </main>
  );
}
