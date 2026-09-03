"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";

import { getDiscoveryMedia } from "@/features/discoveries/discovery-media";
import type { RankedDiscoveryView } from "@/features/recommendations/ranking-contract";

interface MobileDiscoveryRailProps {
  discoveries: RankedDiscoveryView[];
  activeDiscoveryId: string | null;
  onActiveChange: (id: string) => void;
  onOpen: (id: string) => void;
  onPrevious: () => void;
  onNext: () => void;
}

export function MobileDiscoveryRail({
  discoveries,
  activeDiscoveryId,
  onActiveChange,
  onOpen,
  onPrevious,
  onNext,
}: MobileDiscoveryRailProps) {
  const railRef = useRef<HTMLDivElement>(null);
  const scrollFrameRef = useRef<number | null>(null);

  useEffect(() => {
    const rail = railRef.current;
    const activeCard = rail?.querySelector<HTMLElement>(
      `[data-discovery-id="${activeDiscoveryId}"]`,
    );
    if (!activeCard) return;
    const reducedMotion =
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

    activeCard.scrollIntoView({
      behavior: reducedMotion ? "auto" : "smooth",
      block: "nearest",
      inline: "center",
    });
  }, [activeDiscoveryId]);

  useEffect(
    () => () => {
      if (scrollFrameRef.current !== null) {
        cancelAnimationFrame(scrollFrameRef.current);
      }
    },
    [],
  );

  function syncActiveCard() {
    if (scrollFrameRef.current !== null) return;

    scrollFrameRef.current = requestAnimationFrame(() => {
      scrollFrameRef.current = null;
      const rail = railRef.current;
      if (!rail) return;

      const railCenter = rail.scrollLeft + rail.clientWidth / 2;
      const cards = Array.from(rail.querySelectorAll<HTMLElement>("[data-discovery-id]"));
      const nearestCard = cards.reduce<HTMLElement | null>((nearest, card) => {
        if (!nearest) return card;
        const cardCenter = card.offsetLeft + card.offsetWidth / 2;
        const nearestCenter = nearest.offsetLeft + nearest.offsetWidth / 2;
        return Math.abs(cardCenter - railCenter) < Math.abs(nearestCenter - railCenter)
          ? card
          : nearest;
      }, null);
      const nextId = nearestCard?.dataset.discoveryId;
      if (nextId && nextId !== activeDiscoveryId) onActiveChange(nextId);
    });
  }

  const activeIndex = Math.max(
    0,
    discoveries.findIndex((discovery) => discovery.id === activeDiscoveryId),
  );

  return (
    <section className="mobile-discovery-rail" aria-label="Ranked discovery rail">
      <div className="mobile-discovery-rail__handle" aria-hidden="true" />
      <div
        ref={railRef}
        className="mobile-discovery-rail__track"
        onScroll={syncActiveCard}
        aria-label={`Recommendation ${activeIndex + 1} of ${discoveries.length}`}
      >
        {discoveries.map((discovery, index) => {
          const media = getDiscoveryMedia(discovery);
          const active = discovery.id === activeDiscoveryId;

          return (
            <article
              key={discovery.id}
              className="mobile-discovery-rail__card"
              data-discovery-id={discovery.id}
              data-active={active}
              aria-current={active ? "true" : undefined}
            >
              <div className="mobile-discovery-rail__image" aria-hidden="true">
                <Image
                  src={media.src}
                  alt=""
                  width={78}
                  height={108}
                  style={{
                    height: "100%",
                    objectFit: "cover",
                    objectPosition: media.objectPosition,
                    width: "100%",
                  }}
                />
              </div>
              <button
                type="button"
                className="mobile-discovery-rail__open"
                onClick={() => onOpen(discovery.id)}
              >
                <small>
                  {String(index + 1).padStart(2, "0")} · {discovery.neighborhood}
                </small>
                <strong>{discovery.name}</strong>
                <span>
                  {discovery.category} · {discovery.priceContext}
                </span>
              </button>
            </article>
          );
        })}
      </div>
      <div
        className="mobile-discovery-rail__controls"
        aria-label="Move through recommendations"
      >
        <button type="button" onClick={onPrevious} aria-label="Previous ranked discovery">
          ←
        </button>
        <button type="button" onClick={onNext} aria-label="Next ranked discovery">
          →
        </button>
      </div>
    </section>
  );
}
