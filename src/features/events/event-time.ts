import type { EventPhase, EventState, PublicEvent } from "./event-contract";

export function eventPhase(
  event: Pick<PublicEvent, "startsAt" | "endsAt" | "state">,
  now = new Date(),
): EventPhase {
  if (event.state !== "scheduled") return event.state;
  const instant = now.getTime();
  if (instant < Date.parse(event.startsAt)) return "upcoming";
  if (instant < Date.parse(event.endsAt)) return "ongoing";
  return "past";
}

export function eventPhaseLabel(phase: EventPhase): string {
  return phase === "upcoming"
    ? "Upcoming"
    : phase === "ongoing"
      ? "Happening now"
      : phase === "past"
        ? "Past"
        : phase === "postponed"
          ? "Postponed"
          : "Cancelled";
}

function dateTimeFormatter(timeZone: string) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone,
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
}

export function formatEventDateTime(value: string, timeZone: string): string {
  return dateTimeFormatter(timeZone).format(new Date(value));
}

export function formatEventSchedule(
  event: Pick<PublicEvent, "startsAt" | "endsAt" | "timeZone">,
) {
  return {
    start: formatEventDateTime(event.startsAt, event.timeZone),
    end: formatEventDateTime(event.endsAt, event.timeZone),
    timeZone: event.timeZone,
  };
}

export function eventStateDescription(state: EventState): string | null {
  if (state === "postponed")
    return "This event has been postponed. Check the source for a revised time.";
  if (state === "cancelled")
    return "This event has been cancelled. Check the source for any further information.";
  return null;
}
