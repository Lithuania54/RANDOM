import { describe, expect, it } from "vitest";

import {
  deriveExplorerIdentity,
  getExplorerIdentityCandidates,
} from "@/features/onboarding/explorer-identity";
import type { DerivedPreference } from "@/features/onboarding/preference-derivation";

function preference(
  trait: DerivedPreference["trait"],
  value: number,
  confidence = 0.5,
): DerivedPreference {
  return {
    trait,
    value,
    confidence,
    evidenceCount: 3,
    positiveEvidence: value > 0 ? confidence : 0,
    negativeEvidence: value < 0 ? confidence : 0,
  };
}

describe("Explorer identity derivation", () => {
  it("selects an understated identity from actual dominant evidence", () => {
    const identity = deriveExplorerIdentity([
      preference("quiet", 0.8),
      preference("architectural", 0.6),
      preference("historic", 0.42),
    ]);
    expect(identity.title).toBe("Quiet City Reader");
    expect(identity.explanation).toContain("quieter places");
    expect(identity.signals.map((signal) => signal.trait)).toContain("quiet");
  });

  it("surfaces supported nuance instead of forcing a contradiction away", () => {
    const identity = deriveExplorerIdentity([
      preference("unexpected", 0.62),
      preference("historic", 0.48),
      preference("architectural", 0.36),
    ]);
    expect(identity.nuances).toContain(
      "Less-obvious routes still need a strong sense of city context.",
    );
  });

  it("uses an honest insufficient-evidence result after extensive skips", () => {
    const identity = deriveExplorerIdentity([]);
    expect(identity.title).toBe("Still Taking Shape");
    expect(identity.explanation).toMatch(/not enough evidence/i);
  });

  it("exposes the full identity vocabulary for content review", () => {
    expect(getExplorerIdentityCandidates()).toEqual([
      "Quiet City Reader",
      "Open-Air Wanderer",
      "Side-Street Seeker",
      "Cultural Roamer",
      "Shared-Table Explorer",
      "Atmosphere Collector",
      "Still Taking Shape",
    ]);
  });
});
