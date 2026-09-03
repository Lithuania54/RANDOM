import type { UserPreferenceEvidence } from "@/features/recommendations/ranking-contract";

export const RANKING_REVIEW_PROFILES = [
  {
    id: "cold-start",
    label: "Cold Start",
    summary: "No private taste evidence; context, distance, quality, and variety lead.",
    preferences: [],
  },
  {
    id: "quiet-architecture",
    label: "Quiet Architecture",
    summary: "Prefers calm, architectural places and avoids high-social-energy settings.",
    preferences: [
      preference("quiet", 0.9, 0.86),
      preference("architectural", 0.82, 0.8),
      preference("historic", 0.45, 0.58),
      preference("social", -0.72, 0.74),
    ],
  },
  {
    id: "experimental-art",
    label: "Experimental Culture",
    summary: "Prefers experimental, art-led, and less-obvious cultural settings.",
    preferences: [
      preference("experimental", 0.88, 0.82),
      preference("art-led", 0.86, 0.86),
      preference("unexpected", 0.72, 0.75),
      preference("historic", -0.32, 0.5),
    ],
  },
  {
    id: "outdoor-active",
    label: "Outdoor Active",
    summary: "Prefers movement, open air, and room to range beyond the centre.",
    preferences: [
      preference("outdoor", 0.94, 0.9),
      preference("active", 0.86, 0.84),
      preference("local", 0.48, 0.56),
      preference("quiet", 0.3, 0.48),
    ],
  },
  {
    id: "social-food",
    label: "Social Food",
    summary: "Prefers shared energy and food-led places over quieter settings.",
    preferences: [
      preference("social", 0.92, 0.86),
      preference("food-led", 0.9, 0.82),
      preference("atmospheric", 0.42, 0.52),
      preference("quiet", -0.74, 0.72),
    ],
  },
] as const satisfies readonly RankingReviewProfile[];

export type RankingReviewProfileId = (typeof RANKING_REVIEW_PROFILES)[number]["id"];

export interface RankingReviewProfile {
  id: string;
  label: string;
  summary: string;
  preferences: readonly UserPreferenceEvidence[];
}

function preference(
  trait: UserPreferenceEvidence["trait"],
  value: number,
  confidence: number,
): UserPreferenceEvidence {
  return {
    trait,
    value,
    confidence,
    source: "onboarding",
    ruleVersion: "vilnius-taste-v1",
  };
}

export function getRankingReviewProfile(id: string | undefined): RankingReviewProfile {
  return (
    RANKING_REVIEW_PROFILES.find((profile) => profile.id === id) ??
    RANKING_REVIEW_PROFILES[0]
  );
}
