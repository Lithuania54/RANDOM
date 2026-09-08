import type { CSSProperties } from "react";

import type { WorldDiscovery } from "@/features/world/world-discovery";

export type BeaconState =
  | "default"
  | "high"
  | "medium"
  | "hover"
  | "focus"
  | "selected"
  | "journey"
  | "journey-next"
  | "event"
  | "visited"
  | "community"
  | "now"
  | "cluster";

export interface BeaconPosition {
  xPercent: number;
  yPercent: number;
}

export type BeaconVariant =
  "aperture" | "orbit" | "quiet" | "route-stop" | "sticker-mark" | "stamp";

interface BeaconProps {
  discovery: WorldDiscovery;
  state: BeaconState;
  variant?: BeaconVariant;
  position?: BeaconPosition;
  sequence?: number;
  onSelect: (id: string, origin?: HTMLElement) => void;
}

export interface BeaconStateContext {
  activeDiscoveryId?: string | null;
  eventDiscoveryId?: string | null;
  journeyStopIds?: ReadonlySet<string>;
  nextJourneyStopId?: string | null;
  visitedIds?: ReadonlySet<string>;
}

export function resolveBeaconState(
  discovery: WorldDiscovery,
  selectedId: string | null,
  isTonightLens: boolean,
  context: BeaconStateContext = {},
): BeaconState {
  if (discovery.id === context.eventDiscoveryId) return "event";
  if (discovery.id === selectedId) return "selected";
  if (context.visitedIds?.has(discovery.id)) return "visited";
  if (discovery.id === context.nextJourneyStopId) return "journey-next";
  if (context.journeyStopIds?.has(discovery.id)) return "journey";
  if (discovery.id === context.activeDiscoveryId) return "focus";
  if (isTonightLens && discovery.timeContext === "evening") return "now";
  if (discovery.communityFlag) return "community";
  if (discovery.qualitativeMatch === "strong") return "high";
  if (discovery.qualitativeMatch === "worth-a-look") return "medium";
  return "default";
}

function describeState(state: BeaconState): string {
  const labels: Record<BeaconState, string> = {
    default: "recommended discovery",
    high: "strong match",
    medium: "considered match",
    hover: "hover preview",
    focus: "keyboard focus preview",
    selected: "selected discovery",
    journey: "authored journey stop",
    "journey-next": "next authored journey stop",
    event: "fictional event specimen at a verified place",
    visited: "found journey stop",
    community: "community-suggested place",
    now: "evening-friendly place",
    cluster: "discovery area",
  };

  return labels[state];
}

export function Beacon({
  discovery,
  state,
  variant = "aperture",
  position,
  sequence,
  onSelect,
}: BeaconProps) {
  const style = position
    ? ({
        "--beacon-x": `${position.xPercent}%`,
        "--beacon-y": `${position.yPercent}%`,
      } as CSSProperties)
    : undefined;

  return (
    <button
      type="button"
      className={`beacon beacon--${state} beacon--${variant}${position ? "" : " beacon--geographic"}`}
      data-category={discovery.category}
      data-discovery-id={discovery.id}
      data-discovery-trigger="map"
      style={style}
      aria-label={`${discovery.name}, ${describeState(state)}`}
      aria-pressed={state === "selected" || state === "event"}
      onClick={(event) => onSelect(discovery.id, event.currentTarget)}
    >
      <span className="beacon__visual" aria-hidden="true">
        <span className="beacon__ring" />
        <span className="beacon__core" />
        <span className="beacon__orbit" />
        {sequence ? <span className="beacon__sequence">{sequence}</span> : null}
        {state === "event" ? (
          <span className="beacon__event-bars">
            <i />
            <i />
            <i />
          </span>
        ) : null}
        {state === "community" ? <span className="beacon__community-ring" /> : null}
        {state === "cluster" ? (
          <span className="beacon__cluster-dots">
            <i />
            <i />
            <i />
          </span>
        ) : null}
      </span>
      <span className="beacon__label">{discovery.name}</span>
    </button>
  );
}
