import Link from "next/link";

import type { PublicEvent } from "./event-contract";
import {
  eventPhase,
  eventPhaseLabel,
  eventStateDescription,
  formatEventDateTime,
  formatEventSchedule,
} from "./event-time";
import styles from "./events.module.css";

export function EventPage({ event, now }: { event: PublicEvent; now?: Date }) {
  const phase = eventPhase(event, now);
  const schedule = formatEventSchedule(event);
  const lifecycleNote = eventStateDescription(event.state);
  return (
    <main className={styles.page} data-event-slug={event.slug}>
      <nav className={styles.nav} aria-label="Event navigation">
        <Link href="/explore">Explore Vilnius</Link>
      </nav>
      <article className={styles.event}>
        <header className={styles.header}>
          <p className={styles.eyebrow}>{eventPhaseLabel(phase)}</p>
          <h1>{event.title}</h1>
          <p className={styles.summary}>{event.summary}</p>
        </header>
        {lifecycleNote ? <p className={styles.notice}>{lifecycleNote}</p> : null}
        <dl className={styles.facts}>
          <div>
            <dt>Starts</dt>
            <dd>
              <time dateTime={event.startsAt}>{schedule.start}</time>
            </dd>
          </div>
          <div>
            <dt>Ends</dt>
            <dd>
              <time dateTime={event.endsAt}>{schedule.end}</time>
            </dd>
          </div>
          <div>
            <dt>Time zone</dt>
            <dd>{schedule.timeZone}</dd>
          </div>
          {event.organizerName ? (
            <div>
              <dt>Organiser</dt>
              <dd>{event.organizerName}</dd>
            </div>
          ) : null}
          {event.priceContext ? (
            <div>
              <dt>Price context</dt>
              <dd>
                {event.priceContext === "verify"
                  ? "Verify with organiser"
                  : event.priceContext}
              </dd>
            </div>
          ) : null}
          {event.place ? (
            <div>
              <dt>Place</dt>
              <dd>
                <Link href={`/discoveries/${event.place.slug}`}>{event.place.name}</Link>
              </dd>
            </div>
          ) : event.venueName || event.venueAddress ? (
            <div>
              <dt>Venue</dt>
              <dd>{[event.venueName, event.venueAddress].filter(Boolean).join(" · ")}</dd>
            </div>
          ) : null}
        </dl>
        <section className={styles.provenance} aria-labelledby="event-provenance">
          <h2 id="event-provenance">Source</h2>
          <p>
            {event.source.kind === "editorial"
              ? "Editorially verified record."
              : "External event record."}
            {event.source.provider ? ` Source: ${event.source.provider}.` : ""}
            {event.source.eventId ? ` Source record: ${event.source.eventId}.` : ""}
          </p>
          {event.source.observedAt ? (
            <p>
              Observed{" "}
              <time dateTime={event.source.observedAt}>
                {formatEventDateTime(event.source.observedAt, event.timeZone)}
              </time>
              .
            </p>
          ) : null}
          {event.source.publishedAt ? (
            <p>
              Published{" "}
              <time dateTime={event.source.publishedAt}>
                {formatEventDateTime(event.source.publishedAt, event.timeZone)}
              </time>
              .
            </p>
          ) : null}
          <div className={styles.actions}>
            {event.source.url ? (
              <a href={event.source.url} target="_blank" rel="noreferrer">
                Event source ↗
              </a>
            ) : null}
            {event.bookingUrl ? (
              <a href={event.bookingUrl} target="_blank" rel="noreferrer">
                Booking ↗
              </a>
            ) : null}
          </div>
        </section>
      </article>
    </main>
  );
}
