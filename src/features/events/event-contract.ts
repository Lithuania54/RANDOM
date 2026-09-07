export const EVENT_SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export type EventState = "scheduled" | "postponed" | "cancelled";
export type EventPhase = "upcoming" | "ongoing" | "past" | "postponed" | "cancelled";
export type EventSourceKind = "editorial" | "external";
export type EventPriceContext = "free" | "low" | "moderate" | "varies" | "verify";

export interface PublicEvent {
  id: string;
  slug: string;
  title: string;
  summary: string;
  startsAt: string;
  endsAt: string;
  timeZone: string;
  state: EventState;
  organizerName: string | null;
  venueName: string | null;
  venueAddress: string | null;
  place: { name: string; slug: string } | null;
  bookingUrl: string | null;
  priceContext: EventPriceContext | null;
  source: {
    kind: EventSourceKind;
    provider: string;
    eventId: string | null;
    url: string;
    observedAt: string;
    publishedAt: string | null;
  };
}

export function isEventSlug(value: string): boolean {
  return value.length <= 160 && EVENT_SLUG.test(value);
}

export function isPublicHttpsUrl(value: unknown): value is string {
  if (typeof value !== "string") return false;
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase();
    return (
      url.protocol === "https:" &&
      !url.username &&
      !url.password &&
      !url.port &&
      !host.includes("..") &&
      /^[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?\.[a-z]{2,}$/.test(host) &&
      !/(^|\.)(localhost|local|internal|invalid|test)$/.test(host)
    );
  } catch {
    return false;
  }
}

function asText(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value : null;
}

function asDateTime(value: unknown): string | null {
  if (typeof value !== "string" || Number.isNaN(Date.parse(value))) return null;
  return value;
}

function asSourceKind(value: unknown): EventSourceKind | null {
  return value === "editorial" || value === "external" ? value : null;
}

function asEventState(value: unknown): EventState | null {
  return value === "scheduled" || value === "postponed" || value === "cancelled"
    ? value
    : null;
}

function asPriceContext(value: unknown): EventPriceContext | null {
  return value === "free" ||
    value === "low" ||
    value === "moderate" ||
    value === "varies" ||
    value === "verify"
    ? value
    : null;
}

export function parsePublicEvent(row: unknown): PublicEvent | null {
  if (!row || typeof row !== "object") return null;
  const value = row as Record<string, unknown>;
  const id = asText(value.id);
  const slug = asText(value.slug);
  const title = asText(value.title);
  const summary = asText(value.summary);
  const startsAt = asDateTime(value.starts_at);
  const endsAt = asDateTime(value.ends_at);
  const timeZone = asText(value.time_zone);
  const state = asEventState(value.event_state);
  const sourceKind = asSourceKind(value.source_kind);
  const sourceProvider =
    asText(value.source_provider) ??
    (sourceKind === "editorial" ? "Vilnius Discovery editorial" : null);
  const sourceUrl = isPublicHttpsUrl(value.source_url) ? value.source_url : null;
  const sourceObservedAt = asDateTime(value.source_observed_at);
  if (
    !id ||
    !slug ||
    !isEventSlug(slug) ||
    !title ||
    !summary ||
    !startsAt ||
    !endsAt ||
    !timeZone ||
    !state ||
    !sourceKind ||
    !sourceProvider ||
    !sourceUrl ||
    !sourceObservedAt ||
    Date.parse(endsAt) <= Date.parse(startsAt)
  )
    return null;
  try {
    new Intl.DateTimeFormat("en-GB", { timeZone });
  } catch {
    return null;
  }
  const joinedPlace = Array.isArray(value.places) ? value.places[0] : value.places;
  const placeValue = joinedPlace && typeof joinedPlace === "object" ? joinedPlace : null;
  const placeName = placeValue
    ? (asText((placeValue as Record<string, unknown>).canonical_name) ??
      asText((placeValue as Record<string, unknown>).name))
    : null;
  const placeSlug = placeValue
    ? asText((placeValue as Record<string, unknown>).slug)
    : null;
  return {
    id,
    slug,
    title,
    summary,
    startsAt,
    endsAt,
    timeZone,
    state,
    organizerName: asText(value.organizer_name),
    venueName: asText(value.venue_name),
    venueAddress: asText(value.venue_address),
    place:
      placeName && placeSlug && isEventSlug(placeSlug)
        ? { name: placeName, slug: placeSlug }
        : null,
    bookingUrl: isPublicHttpsUrl(value.booking_url) ? value.booking_url : null,
    priceContext: asPriceContext(value.price_context),
    source: {
      kind: sourceKind,
      provider: sourceProvider,
      eventId: asText(value.source_event_id),
      url: sourceUrl,
      observedAt: sourceObservedAt,
      publishedAt: asDateTime(value.source_published_at),
    },
  };
}
