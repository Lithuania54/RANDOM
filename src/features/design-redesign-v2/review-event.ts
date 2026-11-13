import type { PublicEvent } from "@/features/events/event-contract";

/** Private review catalogue; deliberately separate from the production event model. */
export interface ReviewEvent {
  slug: string;
  title: string;
  category: string;
  venueName: string;
  startDate: string;
  endDate: string;
  startTime?: string;
  endTime?: string;
  sourceDate: string;
  sourceUrl: string;
  sourceProvider: string;
  observedAt: string;
  address?: string;
  location?: { longitude: number; latitude: number };
}

export type ReviewEventGroup = "upcoming" | "ongoing" | "past";

function vilniusClock(now: Date) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Vilnius",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)!.value;
  return {
    date: `${part("year")}-${part("month")}-${part("day")}`,
    time: `${part("hour")}:${part("minute")}`,
  };
}

export function reviewEventGroup(event: ReviewEvent, now: Date): ReviewEventGroup {
  const clock = vilniusClock(now);
  if (
    event.endDate < clock.date ||
    (event.endDate === clock.date && event.endTime && event.endTime <= clock.time)
  )
    return "past";
  if (
    event.startDate > clock.date ||
    (event.startDate === clock.date && event.startTime && event.startTime > clock.time)
  )
    return "upcoming";
  return "ongoing";
}

export function reviewEventStatus(event: ReviewEvent, now: Date): string {
  const group = reviewEventGroup(event, now);
  if (group === "past") return "Past event";
  if (group === "upcoming") return "Upcoming";
  if (event.startDate !== event.endDate) return "Programme dates · check hours";
  return event.startTime ? "Started · check programme" : "Today · check hours";
}

export function reviewDateLabel(
  date: string,
  options: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" },
): string {
  // Calendar dates are not UTC event instants. Formatting in UTC preserves the source day.
  return new Intl.DateTimeFormat("en-GB", { ...options, timeZone: "UTC" }).format(
    new Date(`${date}T12:00:00Z`),
  );
}

export function reviewEventDateLabel(event: ReviewEvent): string {
  const start = `${reviewDateLabel(event.startDate)}${event.startTime ? `, ${event.startTime}` : ""}`;
  if (event.endDate !== event.startDate)
    return `${start} – ${reviewDateLabel(event.endDate)}${event.endTime ? `, ${event.endTime}` : ""}`;
  return `${start}${event.endTime ? ` – ${event.endTime}` : ""}`;
}

export function reviewProgramme(
  records: readonly ReviewEvent[],
  event: PublicEvent | null,
): ReviewEvent[] {
  const combined = [...records];
  if (
    event &&
    !combined.some(
      (item) => item.slug === event.slug || item.sourceUrl === event.source.url,
    )
  ) {
    const start = vilniusClock(new Date(event.startsAt));
    const end = vilniusClock(new Date(event.endsAt));
    combined.push({
      slug: event.slug,
      title: event.title,
      category: "Sport",
      venueName: event.venueName ?? "Vilnius",
      startDate: start.date,
      endDate: end.date,
      startTime: start.time,
      endTime: end.time,
      sourceDate: `${start.date} ${start.time} – ${end.date} ${end.time}`,
      sourceUrl: event.source.url,
      sourceProvider: event.source.provider,
      observedAt: "2026-09-14",
    });
  }
  return combined.sort(
    (a, b) =>
      a.startDate.localeCompare(b.startDate) ||
      (a.startTime ?? "").localeCompare(b.startTime ?? "") ||
      a.title.localeCompare(b.title),
  );
}
