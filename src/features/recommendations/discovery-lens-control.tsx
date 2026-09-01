"use client";

import type { LensId } from "@/features/discoveries/discovery";
import { useEffect, useRef } from "react";
import { DISCOVERY_LENSES } from "@/features/recommendations/lenses";

interface DiscoveryLensControlProps {
  activeLens: LensId;
  onChange: (lens: LensId) => void;
}

export function DiscoveryLensControl({ activeLens, onChange }: DiscoveryLensControlProps) {
  const activeLensRef = useRef<HTMLButtonElement>(null);
  const active =
    DISCOVERY_LENSES.find((lens) => lens.id === activeLens) ?? DISCOVERY_LENSES[0];
  const productLenses = DISCOVERY_LENSES.filter((lens) => lens.id !== "surprise");

  useEffect(() => {
    const button = activeLensRef.current;
    if (!button) return;
    const reducedMotion =
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    button.scrollIntoView({
      behavior: reducedMotion ? "auto" : "smooth",
      block: "nearest",
      inline: "center",
    });
  }, [activeLens]);

  return (
    <section className="lens-control" aria-label="Discovery lens">
      <span>Lens</span>
      <div role="group" aria-label="Explore Vilnius through a lens">
        {productLenses.map((lens) => (
          <button
            key={lens.id}
            ref={lens.id === activeLens ? activeLensRef : undefined}
            type="button"
            aria-pressed={lens.id === activeLens}
            onClick={() => onChange(lens.id)}
          >
            {lens.label}
          </button>
        ))}
      </div>
      <p aria-live="polite">{active.cue}</p>
    </section>
  );
}
