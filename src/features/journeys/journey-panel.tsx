import type { RankedDiscoveryView } from "@/features/recommendations/ranking-contract";
import {
  routeEstimateLabel,
  routePathDescription,
  type RouteCoordinate,
} from "@/features/routes/route-contract";

import styles from "./journey-panel.module.css";

interface JourneyPanelProps {
  expectedDurationMinutes: number | null;
  pathCoordinates: readonly RouteCoordinate[] | null;
  stops: RankedDiscoveryView[];
  summary: string;
  title: string;
  selectedId: string | null;
  visitedIds: ReadonlySet<string>;
  nextStopId: string | null;
  onSelect: (id: string, origin?: HTMLElement) => void;
  onExit: () => void;
  onOpenList: () => void;
}

export function JourneyPanel({
  expectedDurationMinutes,
  pathCoordinates,
  stops,
  summary,
  title,
  selectedId,
  visitedIds,
  nextStopId,
  onSelect,
  onExit,
  onOpenList,
}: JourneyPanelProps) {
  const nextStop = stops.find((stop) => stop.id === nextStopId) ?? null;

  return (
    <section className={styles.panel} aria-labelledby="active-journey-title">
      <header>
        <p>Let Vilnius draw the line</p>
        <button type="button" onClick={onExit}>
          Exit journey
        </button>
      </header>
      <h2 id="active-journey-title">Four stops. One authored city thread.</h2>
      <p className={styles.summary}>{title}</p>
      <p className={styles.summary}>{summary}</p>
      <p className={styles.summary}>{routeEstimateLabel(expectedDurationMinutes)}.</p>
      <p className={styles.summary}>{routePathDescription(pathCoordinates)}</p>

      <ol className={styles.stops}>
        {stops.map((stop, index) => {
          const isNext = stop.id === nextStopId;
          const isVisited = visitedIds.has(stop.id);
          return (
            <li key={stop.id} data-next={isNext} data-found={isVisited}>
              <button
                type="button"
                onClick={(event) => onSelect(stop.id, event.currentTarget)}
                aria-current={stop.id === selectedId ? "location" : undefined}
              >
                <span>{String(index + 1).padStart(2, "0")}</span>
                <strong>{stop.name}</strong>
                <small>{isVisited ? "Found" : isNext ? "Next" : stop.neighborhood}</small>
              </button>
            </li>
          );
        })}
      </ol>

      <footer>
        <p aria-live="polite">
          {nextStop ? (
            <>
              Next: <strong>{nextStop.name}</strong>
            </>
          ) : (
            "Journey complete"
          )}
        </p>
        <div>
          {nextStop ? (
            <button
              type="button"
              onClick={(event) => onSelect(nextStop.id, event.currentTarget)}
            >
              Open next stop
            </button>
          ) : null}
          <button type="button" onClick={onOpenList}>
            Open ordered list
          </button>
        </div>
      </footer>
    </section>
  );
}
