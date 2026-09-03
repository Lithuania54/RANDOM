import Image from "next/image";

import { getDiscoveryMedia } from "@/features/discoveries/discovery-media";
import type { RankedDiscoveryView } from "@/features/recommendations/ranking-contract";

interface DiscoveryListProps {
  discoveries: RankedDiscoveryView[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onClose: () => void;
  journeyStops?: RankedDiscoveryView[];
}

export function DiscoveryList({
  discoveries,
  selectedId,
  onSelect,
  onClose,
  journeyStops = [],
}: DiscoveryListProps) {
  return (
    <section className="discovery-list" aria-labelledby="discovery-list-title">
      <header className="discovery-list__header">
        <div>
          <p>Vilnius, through this lens</p>
          <h1 id="discovery-list-title">
            {discoveries.length} places worth a closer look.
          </h1>
        </div>
        <button type="button" onClick={onClose}>
          Map <span aria-hidden="true">×</span>
        </button>
      </header>

      <p className="discovery-list__intro">
        The same recommendations, arranged for scanning. Open a place to see why it fits and
        where it sits in the city.
      </p>

      {journeyStops.length ? (
        <section className="discovery-list__journey" aria-labelledby="journey-list-title">
          <p>Authored geographic journey</p>
          <h2 id="journey-list-title">The line, in order</h2>
          <ol>
            {journeyStops.map((discovery) => (
              <li key={discovery.id}>
                <button type="button" onClick={() => onSelect(discovery.id)}>
                  <strong>{discovery.name}</strong>
                  <span>{discovery.officialAddress}</span>
                </button>
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      <ol className="discovery-list__items">
        {discoveries.map((discovery) => {
          const media = getDiscoveryMedia(discovery);
          return (
            <li key={discovery.id} data-selected={discovery.id === selectedId}>
              <button type="button" onClick={() => onSelect(discovery.id)}>
                <span className="discovery-list__image" aria-hidden="true">
                  <Image
                    src={media.src}
                    alt=""
                    fill
                    sizes="(max-width: 760px) 88px, 160px"
                    style={{ objectPosition: media.objectPosition }}
                  />
                </span>
                <span className="discovery-list__name">
                  <strong>{discovery.name}</strong>
                  <small>
                    {discovery.neighborhood} · {discovery.category}
                  </small>
                </span>
                <span className="discovery-list__reason">{discovery.reasons[0]}</span>
                <span className="discovery-list__match" aria-hidden="true">
                  ↗
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
