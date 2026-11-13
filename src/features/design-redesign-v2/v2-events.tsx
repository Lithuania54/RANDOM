import Image from "next/image";

import type { ReviewEvent, ReviewEventGroup } from "./review-event";
import {
  reviewDateLabel,
  reviewEventDateLabel,
  reviewEventGroup,
  reviewEventStatus,
} from "./review-event";
import styles from "./studio.module.css";
import refinement from "./visual-refinement.module.css";
import type { Phase2TReviewPlace } from "./phase2t-review-data";
import { V2EventsMap, type V2MappedEvent } from "./v2-events-map";
import { V2EditorialMark } from "./v2-editorial-mark";

const sections: { id: ReviewEventGroup; title: string; note: string }[] = [
  { id: "upcoming", title: "Coming up", note: "Published dates · all times in Vilnius" },
  {
    id: "ongoing",
    title: "On the programme",
    note: "Exhibitions and ongoing dates · check venue hours",
  },
  { id: "past", title: "Past events", note: "Kept separate from the current programme" },
];

export function V2Events({
  events,
  places,
  now = new Date(),
}: {
  events: ReviewEvent[];
  places: Phase2TReviewPlace[];
  now?: Date;
}) {
  const normalize = (value: string) =>
    value
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/gi, " ")
      .trim()
      .toLocaleLowerCase("en");
  const placesByName = new Map(places.map((place) => [normalize(place.name), place]));
  const placeForEvent = (event: ReviewEvent) =>
    placesByName.get(normalize(event.venueName));
  const groups = Object.fromEntries(
    sections.map(({ id }) => [
      id,
      events.filter((event) => reviewEventGroup(event, now) === id),
    ]),
  ) as Record<ReviewEventGroup, ReviewEvent[]>;
  const mappedEvents: V2MappedEvent[] = events.flatMap((event) => {
    const place = placeForEvent(event);
    const location = event.location ?? place?.location;
    return location
      ? [
          {
            latitude: location.latitude,
            longitude: location.longitude,
            slug: event.slug,
            title: event.title,
            venueName: event.venueName,
          },
        ]
      : [];
  });
  const featured = [...groups.ongoing, ...groups.upcoming]
    .filter((event, index, records) => {
      const place = placeForEvent(event);
      return (
        Boolean(place?.media) &&
        records.findIndex(
          (record) => normalize(record.venueName) === normalize(event.venueName),
        ) === index
      );
    })
    .slice(0, 8);
  return (
    <article className={`${styles.programme} ${refinement.eventPage}`}>
      <header className={styles.pageHeading}>
        <p>Vilnius · Programme</p>
        <h1>
          <V2EditorialMark variant="crossDouble">Events</V2EditorialMark>
        </h1>
        <span>{events.length} listings</span>
      </header>
      <p className={styles.programmeNote}>
        <V2EditorialMark variant="strikeDots">Published programme</V2EditorialMark>{" "}
        collected 14 September 2026. This is a saved selection, not a live calendar. Check
        the source for changes, tickets, access, and venue hours.
      </p>
      {featured.length > 0 ? (
        <section
          className={refinement.eventFeatures}
          aria-labelledby="featured-events-title"
        >
          <div className={refinement.eventSectionHeading}>
            <p>See the setting before choosing</p>
            <h2 id="featured-events-title">
              Events with a{" "}
              <V2EditorialMark variant="halo">real sense of place</V2EditorialMark>
            </h2>
            <span>
              These listings are paired only with verified photographs of their named
              venues. The photograph shows the setting, not the event itself.
            </span>
          </div>
          <div className={refinement.eventFeatureGrid}>
            {featured.map((event) => {
              const place = placeForEvent(event)!;
              return (
                <a
                  key={event.slug}
                  href={`#${event.slug}`}
                  className={refinement.eventFeature}
                >
                  <span className={refinement.eventFeatureImage}>
                    <Image
                      src={place.media!.src}
                      alt={place.media!.alt}
                      fill
                      loading="eager"
                      sizes="(max-width: 760px) 82vw, (max-width: 1100px) 44vw, 25vw"
                      style={{ objectPosition: place.media!.objectPosition }}
                    />
                  </span>
                  <span className={refinement.eventFeatureCopy}>
                    <span>
                      {event.category} ·{" "}
                      {reviewDateLabel(event.startDate, { day: "numeric", month: "short" })}
                    </span>
                    <strong>{event.title}</strong>
                    <small>{event.venueName} · venue photograph</small>
                  </span>
                </a>
              );
            })}
          </div>
        </section>
      ) : null}
      {mappedEvents.length > 0 ? (
        <section className={refinement.eventMapSection} aria-labelledby="event-map-title">
          <div className={refinement.eventSectionHeading}>
            <p>Programme locations</p>
            <h2 id="event-map-title">
              Events <V2EditorialMark variant="corner">across Vilnius</V2EditorialMark>
            </h2>
            <span>
              {mappedEvents.length} of {events.length} listings have published or verified
              venue coordinates. Select a numbered marker to jump to its programme listing.
            </span>
          </div>
          <V2EventsMap events={mappedEvents} />
        </section>
      ) : null}
      <nav className={styles.programmeNav} aria-label="Event dates">
        {sections
          .filter(({ id }) => groups[id].length > 0)
          .map(({ id, title }) => (
            <a key={id} href={`#${id}`}>
              {title} <span>{groups[id].length}</span>
            </a>
          ))}
        <a href="https://www.vilnius-events.lt/en/" target="_blank" rel="noreferrer">
          Full city calendar ↗
        </a>
      </nav>
      {sections
        .filter(({ id }) => groups[id].length > 0)
        .map(({ id, title, note }) => (
          <section
            key={id}
            id={id}
            className={styles.programmeSection}
            aria-labelledby={`${id}-heading`}
          >
            <div className={styles.programmeMonth}>
              <h2 id={`${id}-heading`}>
                {title} · {groups[id].length}
              </h2>
              <span>{note}</span>
            </div>
            <div className={styles.eventList}>
              {groups[id].map((event) => {
                const place = placeForEvent(event);
                return (
                  <article
                    id={event.slug}
                    key={event.slug}
                    className={styles.eventTicket}
                    aria-labelledby={`${event.slug}-title`}
                  >
                    <div className={styles.eventDate} aria-hidden="true">
                      <span>
                        {id === "ongoing" && event.startDate !== event.endDate
                          ? "Through"
                          : reviewDateLabel(event.startDate, { weekday: "short" })}
                      </span>
                      <strong>
                        {reviewDateLabel(
                          id === "ongoing" ? event.endDate : event.startDate,
                          {
                            day: "2-digit",
                          },
                        )}
                      </strong>
                      <span>
                        {reviewDateLabel(
                          id === "ongoing" ? event.endDate : event.startDate,
                          {
                            month: "short",
                            year: "numeric",
                          },
                        )}
                      </span>
                    </div>
                    <div className={styles.eventMain}>
                      <div className={styles.eventTime}>
                        <strong>{reviewEventDateLabel(event)}</strong>
                        <span className={styles.eventStatus}>
                          {reviewEventStatus(event, now)}
                        </span>
                      </div>
                      <h3 id={`${event.slug}-title`}>{event.title}</h3>
                      <p>{event.venueName}</p>
                      <span className={styles.eventCategory}>{event.category}</span>
                      <a
                        className={styles.action}
                        href={event.sourceUrl}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Programme & details
                      </a>
                      <small>Source: {event.sourceProvider}</small>
                    </div>
                    <div className={`${styles.eventGraphic} ${refinement.eventVisual}`}>
                      {place?.media ? (
                        <>
                          <Image
                            src={place.media.src}
                            alt={place.media.alt}
                            fill
                            sizes="(max-width: 760px) 100vw, 260px"
                            style={{ objectPosition: place.media.objectPosition }}
                          />
                          <span className={refinement.eventVenuePhoto}>
                            Venue photograph
                          </span>
                        </>
                      ) : (
                        <>
                          <span aria-hidden="true">{event.category.slice(0, 1)}</span>
                          <small>{event.category}</small>
                        </>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        ))}
      {events.length === 0 ? (
        <section className={styles.eventEmpty}>
          <h2>The programme is unavailable.</h2>
          <p>Please check the city calendar for published events.</p>
        </section>
      ) : null}
    </article>
  );
}
