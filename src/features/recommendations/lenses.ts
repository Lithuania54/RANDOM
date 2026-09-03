import type { DiscoveryTrait, LensId } from "@/features/discoveries/discovery";
import type { RankFactor } from "@/features/recommendations/ranking-contract";

export interface DiscoveryLens {
  distanceToleranceMultiplier: number;
  factorMultipliers: Partial<Record<RankFactor, number>>;
  id: LensId;
  label: string;
  rankingCue: string;
  shortLabel: string;
  cue: string;
  preferredTraits: DiscoveryTrait[];
  suppressedTraits: DiscoveryTrait[];
}

export const DISCOVERY_LENSES: DiscoveryLens[] = [
  {
    id: "for-you",
    label: "For You",
    shortLabel: "FOR YOU",
    cue: "Vilnius is leaning architectural, local, and open enough to wander.",
    preferredTraits: ["architectural", "local", "unexpected"],
    suppressedTraits: [],
    rankingCue: "Balances the available evidence without inventing missing context.",
    factorMultipliers: {},
    distanceToleranceMultiplier: 1,
  },
  {
    id: "strange",
    label: "Strange",
    shortLabel: "STRANGE",
    cue: "A little friction, an unusual setting, and a story worth retelling.",
    preferredTraits: ["unexpected", "experimental", "atmospheric"],
    suppressedTraits: [],
    rankingCue: "Raises unexpected, experimental, and novelty evidence.",
    factorMultipliers: { context_fit: 1.2, novelty: 1.3, distance_fit: 0.82 },
    distanceToleranceMultiplier: 1.35,
  },
  {
    id: "quiet",
    label: "Quiet",
    shortLabel: "QUIET",
    cue: "Low-volume places with enough room to notice where you are.",
    preferredTraits: ["quiet", "outdoor", "historic"],
    suppressedTraits: ["social"],
    rankingCue: "Raises quiet evidence and lowers high-social-energy fit.",
    factorMultipliers: { taste_match: 1.12, context_fit: 1.28 },
    distanceToleranceMultiplier: 1,
  },
  {
    id: "outside",
    label: "Outside",
    shortLabel: "OUTSIDE",
    cue: "Open-air possibilities weighted toward a longer, unhurried wander.",
    preferredTraits: ["outdoor", "active", "atmospheric"],
    suppressedTraits: [],
    rankingCue: "Raises outdoor and active evidence with a wider distance tolerance.",
    factorMultipliers: { context_fit: 1.28, distance_fit: 0.86 },
    distanceToleranceMultiplier: 1.4,
  },
  {
    id: "tonight",
    label: "Tonight",
    shortLabel: "TONIGHT",
    cue: "Evening-suitable atmosphere, without claiming live opening status.",
    preferredTraits: ["night-friendly", "social", "atmospheric"],
    suppressedTraits: [],
    rankingCue: "Uses night-suitability traits only; live opening state remains unknown.",
    factorMultipliers: { context_fit: 1.34, distance_fit: 1.08 },
    distanceToleranceMultiplier: 0.86,
  },
  {
    id: "culture",
    label: "Culture",
    shortLabel: "CULTURE",
    cue: "Art, architecture, and history arranged as a city conversation.",
    preferredTraits: ["art-led", "architectural", "historic"],
    suppressedTraits: [],
    rankingCue: "Raises art, architecture, history, and experimental culture evidence.",
    factorMultipliers: { taste_match: 1.08, context_fit: 1.24 },
    distanceToleranceMultiplier: 1.08,
  },
  {
    id: "active",
    label: "Active",
    shortLabel: "ACTIVE",
    cue: "Routes and landscapes that reward movement over arrival.",
    preferredTraits: ["active", "outdoor", "local"],
    suppressedTraits: [],
    rankingCue: "Raises movement and outdoor evidence with a wider discovery field.",
    factorMultipliers: { context_fit: 1.3, distance_fit: 0.82 },
    distanceToleranceMultiplier: 1.45,
  },
  {
    id: "surprise",
    label: "Surprise",
    shortLabel: "SURPRISE",
    cue: "One strong place held just outside the obvious path.",
    preferredTraits: ["unexpected", "local", "experimental"],
    suppressedTraits: [],
    rankingCue: "Prioritizes one defensible less-obvious direction.",
    factorMultipliers: { context_fit: 1.16, novelty: 1.42, distance_fit: 0.72 },
    distanceToleranceMultiplier: 1.55,
  },
];

export function getDiscoveryLens(id: LensId): DiscoveryLens {
  return DISCOVERY_LENSES.find((lens) => lens.id === id) ?? DISCOVERY_LENSES[0];
}
