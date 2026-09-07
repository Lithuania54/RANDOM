import { notFound } from "next/navigation";

import { EventPage } from "@/features/events/event-page";
import type { PublicEvent } from "@/features/events/event-contract";

const base: PublicEvent = {
  id: "review-event",
  slug: "event-review-specimen",
  title: "Event detail specimen",
  summary:
    "A development-only detail specimen for reviewing time, lifecycle, provenance, and venue states.",
  startsAt: "2026-09-06T08:00:00.000Z",
  endsAt: "2026-09-06T12:00:00.000Z",
  timeZone: "Europe/Vilnius",
  state: "scheduled",
  organizerName: "Review organiser",
  venueName: "Review venue",
  venueAddress: "Review address",
  place: null,
  bookingUrl: "https://example.org/booking",
  priceContext: "verify",
  source: {
    kind: "external",
    provider: "Review source",
    eventId: "review-event-01",
    url: "https://example.org/source",
    observedAt: "2026-09-01T10:00:00.000Z",
    publishedAt: null,
  },
};

const specimens: [string, PublicEvent, Date][] = [
  ["Upcoming venue override", base, new Date("2026-09-06T07:00:00.000Z")],
  [
    "Ongoing linked place",
    {
      ...base,
      place: { name: "Open Gallery", slug: "open-gallery" },
      venueName: null,
      venueAddress: null,
    },
    new Date("2026-09-06T10:00:00.000Z"),
  ],
  ["Past", base, new Date("2026-09-06T13:00:00.000Z")],
  ["Postponed", { ...base, state: "postponed" }, new Date("2026-09-06T10:00:00.000Z")],
  ["Cancelled", { ...base, state: "cancelled" }, new Date("2026-09-06T10:00:00.000Z")],
];

export default function EventDesignReviewPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <main>
      <header
        style={{ padding: "2rem max(1rem, 6vw)", maxWidth: "880px", margin: "0 auto" }}
      >
        <p>Development-only review</p>
        <h1>Event detail states</h1>
        <p>Controlled specimens only; not event listings or public activity.</p>
      </header>
      {specimens.map(([label, event, now]) => (
        <section
          key={label}
          aria-label={label}
          style={{ borderTop: "1px solid var(--line-subtle)" }}
        >
          <p
            style={{
              margin: "1rem auto 0",
              maxWidth: "880px",
              padding: "0 1rem",
              fontWeight: 700,
            }}
          >
            {label}
          </p>
          <EventPage event={event} now={now} />
        </section>
      ))}
      <section
        aria-label="Empty specimen"
        style={{
          borderTop: "1px solid var(--line-subtle)",
          padding: "2rem max(1rem, 6vw)",
        }}
      >
        <h2>Empty specimen</h2>
        <p>No published event was supplied for this detail state.</p>
      </section>
      <section
        aria-label="Error specimen"
        style={{
          borderTop: "1px solid var(--line-subtle)",
          padding: "2rem max(1rem, 6vw)",
        }}
      >
        <h2>Error specimen</h2>
        <p>Event detail is temporarily unavailable; no event state has been changed.</p>
      </section>
    </main>
  );
}
