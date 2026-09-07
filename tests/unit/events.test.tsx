import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  isEventSlug,
  isPublicHttpsUrl,
  parsePublicEvent,
  type PublicEvent,
} from "@/features/events/event-contract";
import { EventPage } from "@/features/events/event-page";
import { eventPhase, formatEventDateTime } from "@/features/events/event-time";

const event: PublicEvent = {
  id: "event-1",
  slug: "vilnius-marathon-2026",
  title: "Swedbank Vilnius Marathon 2026",
  summary: "A source-backed public event used only to exercise factual detail rendering.",
  startsAt: "2026-09-13T05:00:00.000Z",
  endsAt: "2026-09-13T12:00:00.000Z",
  timeZone: "Europe/Vilnius",
  state: "scheduled",
  organizerName: "Event organiser",
  venueName: null,
  venueAddress: null,
  place: { name: "Open Gallery", slug: "open-gallery" },
  bookingUrl: "https://example.org/booking",
  priceContext: "verify",
  source: {
    kind: "external",
    provider: "Official source",
    eventId: "event-source-1",
    url: "https://example.org/source",
    observedAt: "2026-09-06T10:00:00.000Z",
    publishedAt: null,
  },
};

describe("event time and public response contract", () => {
  it("renders an exact Europe/Vilnius local time across DST boundaries", () => {
    expect(formatEventDateTime("2026-03-29T00:30:00.000Z", "Europe/Vilnius")).toContain(
      "02:30",
    );
    expect(formatEventDateTime("2026-03-29T01:30:00.000Z", "Europe/Vilnius")).toContain(
      "04:30",
    );
    expect(formatEventDateTime("2026-10-25T00:30:00.000Z", "Europe/Vilnius")).toContain(
      "03:30",
    );
    expect(formatEventDateTime("2026-10-25T01:30:00.000Z", "Europe/Vilnius")).toContain(
      "03:30",
    );
  });

  it("classifies start and end boundaries and gives lifecycle overrides precedence", () => {
    expect(eventPhase(event, new Date("2026-09-13T04:59:59.999Z"))).toBe("upcoming");
    expect(eventPhase(event, new Date("2026-09-13T05:00:00.000Z"))).toBe("ongoing");
    expect(eventPhase(event, new Date("2026-09-13T12:00:00.000Z"))).toBe("past");
    expect(
      eventPhase({ ...event, state: "cancelled" }, new Date("2026-09-13T06:00:00.000Z")),
    ).toBe("cancelled");
    expect(
      eventPhase({ ...event, state: "postponed" }, new Date("2026-09-13T06:00:00.000Z")),
    ).toBe("postponed");
  });

  it("accepts only validated public response values and safe event URLs", () => {
    expect(isEventSlug("vilnius-marathon-2026")).toBe(true);
    expect(isEventSlug("../account")).toBe(false);
    expect(isPublicHttpsUrl("https://example.org/source")).toBe(true);
    expect(isPublicHttpsUrl("http://example.org/source")).toBe(false);
    expect(isPublicHttpsUrl("https://user:pass@example.org/source")).toBe(false);
    expect(isPublicHttpsUrl("https://127.0.0.1/source")).toBe(false);
    expect(isPublicHttpsUrl("https://localhost/source")).toBe(false);
    expect(isPublicHttpsUrl("https://example.org:8443/source")).toBe(false);
    expect(parsePublicEvent({ ...event, starts_at: event.startsAt })).toBeNull();
    expect(
      parsePublicEvent({
        id: event.id,
        slug: event.slug,
        title: event.title,
        summary: event.summary,
        starts_at: event.startsAt,
        ends_at: event.endsAt,
        time_zone: event.timeZone,
        event_state: event.state,
        source_kind: event.source.kind,
        source_provider: event.source.provider,
        source_observed_at: event.source.observedAt,
        source_url: "javascript:alert(1)",
        booking_url: event.bookingUrl,
        places: { canonical_name: "Open Gallery", slug: "open-gallery" },
      }),
    ).toBeNull();
  });

  it("renders semantic time, linked place, lifecycle status, and factual source links", () => {
    const { rerender } = render(
      <EventPage event={event} now={new Date("2026-09-13T06:00:00.000Z")} />,
    );
    expect(screen.getByRole("heading", { name: event.title })).toBeInTheDocument();
    expect(screen.getByText("Happening now")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Open Gallery" })).toHaveAttribute(
      "href",
      "/discoveries/open-gallery",
    );
    expect(screen.getByRole("link", { name: /Event source/ })).toHaveAttribute(
      "href",
      event.source.url,
    );
    expect(screen.getByText("Verify with organiser")).toBeInTheDocument();
    expect(document.querySelectorAll("time").length).toBeGreaterThanOrEqual(2);
    rerender(
      <EventPage
        event={{ ...event, state: "cancelled" }}
        now={new Date("2026-09-13T06:00:00.000Z")}
      />,
    );
    expect(screen.getByText("Cancelled")).toBeInTheDocument();
    expect(screen.getByText(/has been cancelled/)).toBeInTheDocument();
  });
});
