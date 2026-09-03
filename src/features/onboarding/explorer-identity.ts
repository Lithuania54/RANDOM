import type { DiscoveryTrait } from "@/features/discoveries/discovery";
import type { DerivedPreference } from "@/features/onboarding/preference-derivation";

export interface ExplorerSignal {
  trait: DiscoveryTrait;
  label: string;
  direction: "leans-toward" | "leans-away" | "balanced";
}

export interface ExplorerIdentity {
  id: string;
  title: string;
  explanation: string;
  signals: ExplorerSignal[];
  nuances: string[];
}

interface IdentityCandidate {
  id: string;
  title: string;
  traits: Partial<Record<DiscoveryTrait, number>>;
}

const candidates: IdentityCandidate[] = [
  {
    id: "quiet-city-reader",
    title: "Quiet City Reader",
    traits: { quiet: 0.5, architectural: 0.2, historic: 0.2, atmospheric: 0.1 },
  },
  {
    id: "open-air-wanderer",
    title: "Open-Air Wanderer",
    traits: { outdoor: 0.45, active: 0.3, unexpected: 0.15, local: 0.1 },
  },
  {
    id: "side-street-seeker",
    title: "Side-Street Seeker",
    traits: { unexpected: 0.5, local: 0.25, experimental: 0.15, active: 0.1 },
  },
  {
    id: "cultural-roamer",
    title: "Cultural Roamer",
    traits: { "art-led": 0.35, historic: 0.3, architectural: 0.25, quiet: 0.1 },
  },
  {
    id: "shared-table-explorer",
    title: "Shared-Table Explorer",
    traits: { social: 0.5, "food-led": 0.2, local: 0.15, active: 0.15 },
  },
  {
    id: "atmosphere-collector",
    title: "Atmosphere Collector",
    traits: { atmospheric: 0.5, historic: 0.2, quiet: 0.15, unexpected: 0.15 },
  },
];

const positiveSignalCopy: Record<DiscoveryTrait, string> = {
  active: "routes with some movement",
  architectural: "places shaped by architecture",
  "art-led": "art-led discoveries",
  atmospheric: "a strong sense of atmosphere",
  experimental: "culture still taking shape",
  "food-led": "food as part of the destination",
  historic: "history you can see in place",
  local: "locally specific places",
  "night-friendly": "evening-oriented settings",
  outdoor: "time in the open air",
  quiet: "quieter places",
  social: "shared energy",
  unexpected: "less-obvious discoveries",
};

const negativeSignalCopy: Record<DiscoveryTrait, string> = {
  active: "a slower exploring pace",
  architectural: "feeling over formal architecture",
  "art-led": "experiences beyond art-led venues",
  atmospheric: "clear form over atmosphere",
  experimental: "established stories over experiments",
  "food-led": "destinations not led by food",
  historic: "current work over historic context",
  local: "well-established city references",
  "night-friendly": "daytime settings",
  outdoor: "interior experiences",
  quiet: "places with more energy",
  social: "room to explore alone",
  unexpected: "known city anchors",
};

const signalLabel: Record<DiscoveryTrait, string> = {
  active: "Active pace",
  architectural: "Architecture",
  "art-led": "Art led",
  atmospheric: "Atmosphere",
  experimental: "Experimental culture",
  "food-led": "Food led",
  historic: "Historic context",
  local: "Local specificity",
  "night-friendly": "Evening context",
  outdoor: "Open air",
  quiet: "Quiet pace",
  social: "Shared energy",
  unexpected: "Unexpected places",
};

function preferenceMap(preferences: readonly DerivedPreference[]) {
  return new Map(preferences.map((preference) => [preference.trait, preference]));
}

function identityScore(
  candidate: IdentityCandidate,
  preferences: ReadonlyMap<DiscoveryTrait, DerivedPreference>,
): number {
  return Object.entries(candidate.traits).reduce((score, [trait, weight]) => {
    const preference = preferences.get(trait as DiscoveryTrait);
    if (!preference || !weight) return score;
    return score + Math.max(0, preference.value) * preference.confidence * weight;
  }, 0);
}

export function deriveExplorerIdentity(
  preferences: readonly DerivedPreference[],
): ExplorerIdentity {
  const byTrait = preferenceMap(preferences);
  const rankedSignals = [...preferences]
    .filter((preference) => preference.confidence >= 0.05)
    .sort(
      (left, right) =>
        right.confidence * Math.max(0.2, Math.abs(right.value)) -
          left.confidence * Math.max(0.2, Math.abs(left.value)) ||
        left.trait.localeCompare(right.trait),
    );

  const chosen = candidates
    .map((candidate) => ({ candidate, score: identityScore(candidate, byTrait) }))
    .sort(
      (left, right) =>
        right.score - left.score || left.candidate.id.localeCompare(right.candidate.id),
    )[0];

  const signals: ExplorerSignal[] = rankedSignals.slice(0, 5).map((preference) => ({
    trait: preference.trait,
    label: signalLabel[preference.trait],
    direction:
      Math.abs(preference.value) < 0.12
        ? "balanced"
        : preference.value > 0
          ? "leans-toward"
          : "leans-away",
  }));

  const described = rankedSignals
    .filter((preference) => Math.abs(preference.value) >= 0.12)
    .slice(0, 2)
    .map((preference) =>
      preference.value > 0
        ? positiveSignalCopy[preference.trait]
        : negativeSignalCopy[preference.trait],
    );

  const nuances: string[] = [];
  if (
    (byTrait.get("quiet")?.value ?? 0) > 0.18 &&
    (byTrait.get("active")?.value ?? 0) > 0.18
  ) {
    nuances.push("You often chose movement without choosing noise.");
  }
  if (
    (byTrait.get("quiet")?.value ?? 0) > 0.18 &&
    (byTrait.get("social")?.value ?? 0) > 0.18
  ) {
    nuances.push("Your choices leave room for both shared energy and quieter pauses.");
  }
  if (
    (byTrait.get("unexpected")?.value ?? 0) > 0.18 &&
    Math.max(
      byTrait.get("historic")?.value ?? 0,
      byTrait.get("architectural")?.value ?? 0,
    ) > 0.18
  ) {
    nuances.push("Less-obvious routes still need a strong sense of city context.");
  }
  const mixed = rankedSignals.find(
    (preference) =>
      preference.positiveEvidence >= 0.12 && preference.negativeEvidence >= 0.12,
  );
  if (mixed && nuances.length < 2) {
    nuances.push(
      `Your choices shifted around ${signalLabel[mixed.trait].toLowerCase()}, so it remains a softer signal.`,
    );
  }

  if (!chosen || chosen.score < 0.015 || described.length === 0) {
    return {
      id: "still-taking-shape",
      title: "Still Taking Shape",
      explanation:
        "You left most comparisons open, so there is not enough evidence for a stronger summary yet.",
      signals,
      nuances,
    };
  }

  return {
    id: chosen.candidate.id,
    title: chosen.candidate.title,
    explanation: `Your choices leaned toward ${described.join(" and ")}.`,
    signals,
    nuances: nuances.slice(0, 2),
  };
}

export function getExplorerIdentityCandidates(): readonly string[] {
  return [...candidates.map((candidate) => candidate.title), "Still Taking Shape"];
}
