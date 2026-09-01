"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";

import type { Discovery } from "@/features/discoveries/discovery";
import { rankMockDiscoveries } from "@/features/recommendations/mock-ranking";
import { Beacon, type BeaconVariant } from "@/features/world/beacon";
import {
  DEFAULT_WORLD_PRESENTATION,
  WORLD_TREATMENTS,
  type WorldTreatmentId,
} from "@/features/world/mapbox-spatial-model";
import { WorldScene } from "@/features/world/world-scene";

import styles from "./journey-playground-review.module.css";

export type JourneyReviewView =
  | "all"
  | "home-a"
  | "home-b"
  | "home-c"
  | "map"
  | "beacons"
  | "selected"
  | "events"
  | "combined";

export type JourneyPaletteId = Extract<
  WorldTreatmentId,
  "bright-journey" | "printed-atlas" | "street-playground"
>;

interface JourneyPlaygroundReviewProps {
  verifiedDiscoveries: Discovery[];
  reviewRequiredDiscoveries: Discovery[];
  initialPalette: JourneyPaletteId;
  view: JourneyReviewView;
}

interface CategoryObject {
  id: string;
  label: string;
  object: string;
  detail: string;
}

const categoryObjects: CategoryObject[] = [
  { id: "museum", label: "Museum", object: "Ticket", detail: "admission edge + stub" },
  { id: "street", label: "Street", object: "Paste-up", detail: "torn corner + wheatpaste" },
  { id: "food", label: "Food", object: "Receipt", detail: "thermal strip + tally" },
  { id: "nature", label: "Nature", object: "Trail card", detail: "contour + path notch" },
  { id: "night", label: "Night", object: "Poster", detail: "high contrast + time band" },
  { id: "event", label: "Event", object: "Invite", detail: "fold + live-state tab" },
  {
    id: "community",
    label: "Community",
    object: "Hand-mark",
    detail: "human trace + provenance",
  },
];

const eventStudies = [
  {
    title: "After Rain",
    time: "19:30 specimen",
    place: "Sample courtyard · Naujamiestis",
    distance: "18 min specimen",
    type: "Listening session",
    price: "Free specimen",
    relevance: "Quiet mood",
    live: "Starting soon state",
    color: "tomato",
  },
  {
    title: "Open Walls Late",
    time: "21:00 specimen",
    place: "Sample art yard · Station District",
    distance: "23 min specimen",
    type: "Open studios",
    price: "€8 specimen",
    relevance: "Strange lens",
    live: "Doors open state",
    color: "purple",
  },
  {
    title: "Night Tram Drawing Club",
    time: "20:15 specimen",
    place: "Sample stop · City centre",
    distance: "12 min specimen",
    type: "Drawing walk",
    price: "€4 specimen",
    relevance: "Social mood",
    live: "Few places state",
    color: "ink",
  },
  {
    title: "Sunday Table No. 4",
    time: "11:00 specimen",
    place: "Sample kitchen · Paupys",
    distance: "16 min specimen",
    type: "Shared breakfast",
    price: "€12 specimen",
    relevance: "Food lens",
    live: "Booking state",
    color: "pink",
  },
  {
    title: "River Light Walk",
    time: "20:45 specimen",
    place: "Sample river meeting point",
    distance: "9 min specimen",
    type: "Guided walk",
    price: "Free specimen",
    relevance: "Outside mood",
    live: "Weather check state",
    color: "sky",
  },
  {
    title: "Basement Film Notes",
    time: "18:40 specimen",
    place: "Sample screening room · Old Town",
    distance: "14 min specimen",
    type: "Short films",
    price: "€6 specimen",
    relevance: "Culture lens",
    live: "Waitlist state",
    color: "sun",
  },
] as const;

const paletteIds: JourneyPaletteId[] = [
  "bright-journey",
  "printed-atlas",
  "street-playground",
];

const beaconFamilies: Array<{
  id: Extract<BeaconVariant, "route-stop" | "sticker-mark" | "stamp">;
  name: string;
  note: string;
}> = [
  {
    id: "route-stop",
    name: "Route Stop",
    note: "Recommended. A small stop threaded by the Journey Line; readable without resembling a pin.",
  },
  {
    id: "sticker-mark",
    name: "Sticker Mark",
    note: "The playful high-energy option for temporary discoveries and category moments.",
  },
  {
    id: "stamp",
    name: "Stamp",
    note: "A collected-state form suited to saved places and route completion moments.",
  },
];

const noop = () => undefined;

function JourneyLine({ compact = false }: { compact?: boolean }) {
  return (
    <svg
      className={compact ? styles.journeyLineCompact : styles.journeyLine}
      viewBox="0 0 900 300"
      role="img"
      aria-label="A hand-drawn route connecting four discovery stops"
      preserveAspectRatio="none"
    >
      <path
        className={styles.routeShadow}
        d="M-20 238 C98 174 118 56 244 93 S393 274 515 187 S650 50 744 92 S838 186 930 103"
      />
      <path
        className={styles.routeStroke}
        d="M-20 238 C98 174 118 56 244 93 S393 274 515 187 S650 50 744 92 S838 186 930 103"
      />
      {[
        { x: 133, y: 113 },
        { x: 362, y: 212 },
        { x: 612, y: 105 },
        { x: 805, y: 133 },
      ].map((point, index) => (
        <g key={point.x} className={styles.routeStop}>
          <circle cx={point.x} cy={point.y} r="15" />
          <text x={point.x} y={point.y + 4} textAnchor="middle">
            {index + 1}
          </text>
        </g>
      ))}
      <text className={styles.svgLettering} x="565" y="65" transform="rotate(-7 565 65)">
        VNO / GO
      </text>
    </svg>
  );
}

function ReviewStamp({ children, dark = false }: { children: string; dark?: boolean }) {
  return (
    <span className={dark ? styles.reviewStampDark : styles.reviewStamp}>{children}</span>
  );
}

function ContextRibbon() {
  const [context, setContext] = useState({
    time: "3 hours",
    budget: "€20",
    travel: "walk + bus",
    mood: "curious",
  });

  return (
    <div className={styles.contextRibbon} aria-label="Journey context controls">
      {Object.entries(context).map(([key, value]) => (
        <button
          key={key}
          type="button"
          onClick={() =>
            setContext((current) => ({
              ...current,
              [key]:
                key === "time"
                  ? value === "3 hours"
                    ? "all day"
                    : "3 hours"
                  : key === "budget"
                    ? value === "€20"
                      ? "free"
                      : "€20"
                    : key === "travel"
                      ? value === "walk + bus"
                        ? "bike"
                        : "walk + bus"
                      : value === "curious"
                        ? "quiet"
                        : "curious",
            }))
          }
        >
          <span>{key}</span>
          <strong>{value}</strong>
        </button>
      ))}
    </div>
  );
}

function PhotoStudy({
  src,
  alt,
  className,
}: {
  src: string;
  alt: string;
  className?: string;
}) {
  return (
    <figure className={`${styles.photoStudy} ${className ?? ""}`}>
      <Image src={src} alt={alt} fill sizes="(max-width: 760px) 76vw, 34vw" />
      <figcaption>Design-review photo study</figcaption>
    </figure>
  );
}

function HomeA() {
  return (
    <section
      className={`${styles.home} ${styles.homeA}`}
      aria-labelledby="home-a-title"
      data-home-direction="a"
    >
      <div className={styles.homeTopline}>
        <strong>Near / Elsewhere</strong>
        <span>Vilnius · Journey 01</span>
        <ReviewStamp>Direction A</ReviewStamp>
      </div>
      <div className={styles.homeACopy}>
        <p className={styles.kicker}>Road Trip Scrapbook</p>
        <h1 id="home-a-title">
          Take the <em>long way</em> through Vilnius.
        </h1>
        <p>
          Four stops, one loose afternoon, and just enough context to let the city surprise
          you.
        </p>
      </div>
      <JourneyLine />
      <PhotoStudy
        src="/images/editorial-earth/mo-museum.jpg"
        alt="Architectural photo study used to test the Journey Playground collage"
        className={styles.homeAPhotoOne}
      />
      <PhotoStudy
        src="/images/editorial-earth/bernardine-garden.jpg"
        alt="Garden photo study used to test the Journey Playground collage"
        className={styles.homeAPhotoTwo}
      />
      <div className={styles.ticket}>
        <span>STOP 02 / CULTURE</span>
        <strong>MO → Užupis</strong>
        <small>12 min · on foot · verified places</small>
      </div>
      <div className={styles.scrapNote}>Follow the red thread. Change it whenever.</div>
      <ContextRibbon />
    </section>
  );
}

function CategoryGlyph({ id }: { id: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      {id === "museum" ? (
        <path d="M10 22h44M16 22v28m10-28v28m12-28v28m10-28v28M9 50h46M15 14h34l5 8H10z" />
      ) : null}
      {id === "street" ? <path d="M12 14h40v36H12zM20 22l25 20M44 18L20 46" /> : null}
      {id === "food" ? (
        <path d="M17 10h30v44l-5-4-5 4-5-4-5 4-5-4-5 4zM23 23h18M23 31h12M23 39h16" />
      ) : null}
      {id === "nature" ? (
        <path d="M9 49c15-2 12-20 26-28 9-5 17-3 20-10-1 20-7 37-28 38M27 49c2-12 8-21 20-29" />
      ) : null}
      {id === "night" ? <path d="M14 12h36v40H14zM22 22h20M22 30h20M22 39h12" /> : null}
      {id === "event" ? (
        <path d="M10 18l22-8 22 8v29l-22 8-22-8zM10 18l22 9 22-9M32 27v28" />
      ) : null}
      {id === "community" ? (
        <path d="M9 38c8-20 14-22 18-4 4-25 10-23 12-2 5-17 10-13 15 5M12 48c13 5 27 4 40-3" />
      ) : null}
    </svg>
  );
}

function HomeB() {
  const featured = categoryObjects.slice(0, 6);
  return (
    <section
      className={`${styles.home} ${styles.homeB}`}
      aria-labelledby="home-b-title"
      data-home-direction="b"
    >
      <div className={styles.homeTopline}>
        <strong>Near / Elsewhere</strong>
        <span>Pick a feeling, not a checklist</span>
        <ReviewStamp dark>Direction B</ReviewStamp>
      </div>
      <div className={styles.homeBTitle}>
        <p className={styles.kicker}>City Sticker Book</p>
        <h1 id="home-b-title">What should today feel like?</h1>
      </div>
      <div className={styles.stickerField}>
        {featured.map((item, index) => (
          <button key={item.id} type="button" data-object={item.id}>
            <CategoryGlyph id={item.id} />
            <strong>{item.label}</strong>
            <span>{index % 2 === 0 ? "keep wandering" : "take a closer look"}</span>
          </button>
        ))}
        <div className={styles.stickerMap}>
          <JourneyLine compact />
          <span>VILNIUS / 54.6872° N</span>
        </div>
      </div>
      <ContextRibbon />
    </section>
  );
}

function HomeC() {
  return (
    <section
      className={`${styles.home} ${styles.homeC}`}
      aria-labelledby="home-c-title"
      data-home-direction="c"
    >
      <div className={styles.posterIndex}>03 — 75</div>
      <div className={styles.homeCTitle}>
        <p className={styles.kicker}>Living Poster Map</p>
        <h1 id="home-c-title">VILNIUS, UNFOLDED.</h1>
        <p>
          Build a route from the city’s current texture—not from a universal search box.
        </p>
      </div>
      <JourneyLine />
      <PhotoStudy
        src="/images/editorial-earth/hales-market.jpg"
        alt="Market photo study used in the Living Poster Map direction"
        className={styles.homeCPhotoOne}
      />
      <PhotoStudy
        src="/images/editorial-earth/lukiskes-prison.jpg"
        alt="Courtyard photo study used in the Living Poster Map direction"
        className={styles.homeCPhotoTwo}
      />
      <div className={styles.verticalLettering}>GO / SEE / STAY</div>
      <div className={styles.posterCallout}>
        <span>NOW PLAYING</span>
        <strong>One afternoon / four discoveries</strong>
        <small>Time, price, pace and provenance remain visible.</small>
      </div>
      <ContextRibbon />
    </section>
  );
}

function SectionHeading({
  index,
  eyebrow,
  title,
  children,
}: {
  index: string;
  eyebrow: string;
  title: string;
  children: string;
}) {
  return (
    <header className={styles.sectionHeading}>
      <p>
        {index} / {eyebrow}
      </p>
      <h2>{title}</h2>
      <span>{children}</span>
    </header>
  );
}

function RealMapStudy({
  discoveries,
  initialPalette,
  compact = false,
}: {
  discoveries: Discovery[];
  initialPalette: JourneyPaletteId;
  compact?: boolean;
}) {
  const ranked = useMemo(
    () => rankMockDiscoveries(discoveries, "for-you", compact ? 7 : 10),
    [compact, discoveries],
  );
  const [palette, setPalette] = useState<JourneyPaletteId>(initialPalette);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const presentation = {
    ...DEFAULT_WORLD_PRESENTATION,
    treatment: palette,
    worldScale: "city" as const,
    show3d: palette !== "printed-atlas",
  };

  return (
    <div
      className={compact ? styles.combinedMap : styles.realMapStudy}
      data-journey-map-study={palette}
    >
      <WorldScene
        key={palette}
        discoveries={ranked}
        selectedId={selectedId}
        activeLens="for-you"
        recenterToken={0}
        onSelect={setSelectedId}
        onOpenList={noop}
        onLocationState={noop}
        initialPresentation={presentation}
        beaconVariant="route-stop"
      />
      <div className={styles.mapTitleCard}>
        <span>REAL MAPBOX REVIEW · VERIFIED SEEDS ONLY</span>
        <strong>{WORLD_TREATMENTS[palette].name}</strong>
        <small>{ranked.length} ranked Beacons · tap a stop to shift the camera</small>
      </div>
      {!compact ? (
        <div className={styles.paletteControls} aria-label="Map palette studies">
          {paletteIds.map((id) => (
            <button
              key={id}
              type="button"
              aria-pressed={palette === id}
              onClick={() => {
                setPalette(id);
                setSelectedId(null);
              }}
            >
              <i data-palette={id} />
              <span>{WORLD_TREATMENTS[id].studyLabel}</span>
              <strong>{WORLD_TREATMENTS[id].name}</strong>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function MapSection({
  discoveries,
  initialPalette,
}: {
  discoveries: Discovery[];
  initialPalette: JourneyPaletteId;
}) {
  return (
    <section className={styles.reviewSection} id="map-palettes" aria-labelledby="map-title">
      <SectionHeading
        index="04"
        eyebrow="Map palettes"
        title="A map that belongs to the journey"
      >
        Mapbox Standard stays. Custom-theme colors, restrained 3D and a rebalanced city
        camera test range without abandoning geographic truth.
      </SectionHeading>
      <RealMapStudy discoveries={discoveries} initialPalette={initialPalette} />
      <div className={styles.mapFindings}>
        <article>
          <strong>Bright Journey · recommended</strong>
          <p>Best continuity with the red Journey Line and category objects.</p>
        </article>
        <article>
          <strong>Printed City Atlas</strong>
          <p>
            Most dependable geography and calmest label field; less emotionally distinct.
          </p>
        </article>
        <article>
          <strong>Street Playground</strong>
          <p>
            Strong poster energy; purple water and pink buildings need restraint in
            production.
          </p>
        </article>
      </div>
    </section>
  );
}

function BeaconSection({ discoveries }: { discoveries: Discovery[] }) {
  const ranked = useMemo(
    () => rankMockDiscoveries(discoveries, "for-you", 3),
    [discoveries],
  );
  return (
    <section className={styles.reviewSection} id="beacons" aria-labelledby="beacons-title">
      <SectionHeading index="05" eyebrow="Beacon families" title="Stops, marks and stamps">
        Each family uses category color but keeps a small footprint, visible focus and a
        clear selected state. None is a conventional map pin.
      </SectionHeading>
      <div className={styles.beaconGrid}>
        {beaconFamilies.map((family, index) => (
          <article
            key={family.id}
            data-beacon-family={family.id}
            data-recommended={family.id === "route-stop" || undefined}
          >
            <div className={styles.beaconStage} data-category={ranked[index].category}>
              <JourneyLine compact />
              <Beacon
                discovery={ranked[index]}
                state={index === 0 ? "selected" : index === 1 ? "high" : "community"}
                variant={family.id}
                position={{ xPercent: 50, yPercent: 50 }}
                onSelect={noop}
              />
            </div>
            <span>Family {index + 1}</span>
            <h3>{family.name}</h3>
            <p>{family.note}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

function SelectedPlaceSection({ discoveries }: { discoveries: Discovery[] }) {
  const mo = discoveries.find((item) => item.slug === "mo-museum") ?? discoveries[0];
  return (
    <section
      className={styles.reviewSection}
      id="selected-place"
      aria-labelledby="selected-title"
    >
      <SectionHeading index="06" eyebrow="Selected place" title="I found something">
        Selection becomes a kept fragment of the journey: photo cutout, verified address,
        route fragment and a stamp—not a generic information drawer.
      </SectionHeading>
      <article className={styles.selectedPlace} data-selected-place="journey-playground">
        <div className={styles.selectedInk}>
          <span>FOUND / STOP 02</span>
          <h3>{mo.name}</h3>
          <p>{mo.editorialSentence}</p>
          <dl>
            <div>
              <dt>Why now</dt>
              <dd>Architecture + contemporary art</dd>
            </div>
            <div>
              <dt>Journey</dt>
              <dd>{mo.mockRankingEvidence.demoTravelMinutes} min · walk</dd>
            </div>
            <div>
              <dt>Address</dt>
              <dd>{mo.officialAddress}</dd>
            </div>
          </dl>
          <a href={mo.sourceUrl}>Official source ↗</a>
        </div>
        <PhotoStudy
          src="/images/editorial-earth/mo-museum.jpg"
          alt="MO Museum architectural photo study"
          className={styles.selectedPhoto}
        />
        <div className={styles.selectedRoute}>
          <JourneyLine compact />
          <strong>Keep going?</strong>
          <span>MO Museum → Užupis Art Incubator · verified points</span>
        </div>
        <div className={styles.foundStamp}>
          FOUND
          <br />
          VILNIUS
          <br />
          {mo.verifiedAt}
        </div>
      </article>
    </section>
  );
}

function EventsSection() {
  return (
    <section className={styles.reviewSection} id="events" aria-labelledby="events-title">
      <SectionHeading
        index="07"
        eyebrow="Event poster system"
        title="The city can change tonight"
      >
        Six fictional specimens test live-state hierarchy and map unfolding. They are visual
        directions only—no event, venue, price or availability below is real data.
      </SectionHeading>
      <div className={styles.eventWarning}>DESIGN-ONLY EVENT SPECIMENS · NOT LIVE DATA</div>
      <div className={styles.eventGrid} data-event-poster-grid="design-only">
        {eventStudies.map((event, index) => (
          <article key={event.title} data-color={event.color}>
            <header>
              <span>SPECIMEN {String(index + 1).padStart(2, "0")}</span>
              <strong>{event.live}</strong>
            </header>
            <h3>{event.title}</h3>
            <p>{event.type}</p>
            <dl>
              <div>
                <dt>Time</dt>
                <dd>{event.time}</dd>
              </div>
              <div>
                <dt>Place</dt>
                <dd>{event.place}</dd>
              </div>
              <div>
                <dt>Distance</dt>
                <dd>{event.distance}</dd>
              </div>
              <div>
                <dt>Price</dt>
                <dd>{event.price}</dd>
              </div>
              <div>
                <dt>Relevance</dt>
                <dd>{event.relevance}</dd>
              </div>
            </dl>
            <footer>
              NOT A REAL EVENT <i>{index + 1}</i>
            </footer>
          </article>
        ))}
      </div>
      <div className={styles.eventMapBehavior}>
        <div className={styles.eventBeacon} aria-hidden="true">
          <i />
          <i />
          <i />
        </div>
        <JourneyLine compact />
        <div className={styles.unfoldedEvent}>
          <span>Tap event Beacon</span>
          <strong>poster unfolds in place</strong>
          <small>Map shifts, route remains visible, live state stays labeled.</small>
        </div>
      </div>
    </section>
  );
}

function CategorySection() {
  return (
    <section className={styles.reviewSection} id="objects" aria-labelledby="objects-title">
      <SectionHeading
        index="08"
        eyebrow="Category objects"
        title="A city made of useful ephemera"
      >
        Object grammar carries category before decoration: one recognizable artifact, one
        category color and one behavior cue.
      </SectionHeading>
      <div className={styles.objectGrid}>
        {categoryObjects.map((item) => (
          <article key={item.id} data-object={item.id}>
            <CategoryGlyph id={item.id} />
            <span>{item.label}</span>
            <strong>{item.object}</strong>
            <small>{item.detail}</small>
          </article>
        ))}
      </div>
    </section>
  );
}

function IntegritySection({ discoveries }: { discoveries: Discovery[] }) {
  return (
    <section
      className={styles.reviewSection}
      id="integrity"
      aria-labelledby="integrity-title"
    >
      <SectionHeading index="09" eyebrow="Data integrity" title="Uncertainty stays visible">
        These records are excluded from every real Mapbox surface above. They remain here as
        an explicit development review queue.
      </SectionHeading>
      <div className={styles.integrityGrid}>
        {discoveries.map((discovery) => (
          <article key={discovery.id}>
            <span>{discovery.verificationStatus.replace("_", " ")}</span>
            <strong>{discovery.name}</strong>
            <p>{discovery.officialAddress}</p>
            <small>{discovery.coordinateSource}</small>
          </article>
        ))}
      </div>
    </section>
  );
}

function CombinedDirection({
  discoveries,
  initialPalette,
}: {
  discoveries: Discovery[];
  initialPalette: JourneyPaletteId;
}) {
  return (
    <main className={styles.combined} data-combined-direction="recommended">
      <RealMapStudy discoveries={discoveries} initialPalette={initialPalette} compact />
      <div className={styles.combinedPoster}>
        <div className={styles.homeTopline}>
          <strong>Near / Elsewhere</strong>
          <ReviewStamp>Recommended blend</ReviewStamp>
        </div>
        <p className={styles.kicker}>Road Trip Scrapbook × Living Poster Map</p>
        <h1>
          LET VILNIUS
          <br />
          <em>DRAW THE LINE.</em>
        </h1>
        <p>
          Start with three hours. Keep the route loose. Every real stop below is verified.
        </p>
        <ContextRibbon />
        <PhotoStudy
          src="/images/editorial-earth/lukiskes-prison.jpg"
          alt="Courtyard photo study for the recommended Journey Playground blend"
          className={styles.combinedPhoto}
        />
        <div className={styles.combinedTicket}>
          <span>STOP 01</span>
          <strong>Lukiškės → MO</strong>
          <small>14 min · culture thread</small>
        </div>
      </div>
      <JourneyLine />
    </main>
  );
}

export function JourneyPlaygroundReview({
  verifiedDiscoveries,
  reviewRequiredDiscoveries,
  initialPalette,
  view,
}: JourneyPlaygroundReviewProps) {
  if (view === "combined") {
    return (
      <CombinedDirection
        discoveries={verifiedDiscoveries}
        initialPalette={initialPalette}
      />
    );
  }

  const isolatedHome = view === "home-a" || view === "home-b" || view === "home-c";
  const show = (target: JourneyReviewView) => view === "all" || view === target;

  return (
    <main className={isolatedHome ? styles.isolatedHome : styles.review}>
      {view === "all" ? (
        <header className={styles.reviewHeader}>
          <div>
            <p>Stage 3.75 · isolated design review</p>
            <h1>Journey Playground</h1>
            <span>Road-trip scrapbook × city poster wall × playful geographic truth.</span>
          </div>
          <nav aria-label="Review sections">
            <a href="#home-directions">Home directions</a>
            <a href="#map-palettes">Map</a>
            <a href="#beacons">Beacons</a>
            <a href="#events">Events</a>
            <Link href="/design-review/mapbox">Stage 3.5 ↗</Link>
          </nav>
        </header>
      ) : null}

      {view === "all" ? (
        <section className={styles.directionIntro} id="home-directions">
          <SectionHeading
            index="01–03"
            eyebrow="Homepage directions"
            title="Three different ways into the same city"
          >
            Every direction keeps time, budget, travel mode and mood visible, then turns the
            route into a narrative rather than a results grid.
          </SectionHeading>
        </section>
      ) : null}
      {show("home-a") ? <HomeA /> : null}
      {show("home-b") ? <HomeB /> : null}
      {show("home-c") ? <HomeC /> : null}
      {show("map") ? (
        <MapSection discoveries={verifiedDiscoveries} initialPalette={initialPalette} />
      ) : null}
      {show("beacons") ? <BeaconSection discoveries={verifiedDiscoveries} /> : null}
      {show("selected") ? <SelectedPlaceSection discoveries={verifiedDiscoveries} /> : null}
      {show("events") ? <EventsSection /> : null}
      {view === "all" ? <CategorySection /> : null}
      {view === "all" ? <IntegritySection discoveries={reviewRequiredDiscoveries} /> : null}
    </main>
  );
}
