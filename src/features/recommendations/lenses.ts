import type { DiscoveryTrait, LensId } from "@/features/discoveries/discovery";

export interface DiscoveryLens {
  id: LensId;
  label: string;
  shortLabel: string;
  cue: string;
  preferredTraits: DiscoveryTrait[];
}

export const DISCOVERY_LENSES: DiscoveryLens[] = [
  {
    id: "for-you",
    label: "For You",
    shortLabel: "FOR YOU",
    cue: "Vilnius is leaning architectural, local, and open enough to wander.",
    preferredTraits: ["architectural", "local", "unexpected"],
  },
  {
    id: "strange",
    label: "Strange",
    shortLabel: "STRANGE",
    cue: "A little friction, an unusual setting, and a story worth retelling.",
    preferredTraits: ["unexpected", "experimental", "atmospheric"],
  },
  {
    id: "quiet",
    label: "Quiet",
    shortLabel: "QUIET",
    cue: "Low-volume places with enough room to notice where you are.",
    preferredTraits: ["quiet", "outdoor", "historic"],
  },
  {
    id: "outside",
    label: "Outside",
    shortLabel: "OUTSIDE",
    cue: "Open-air possibilities weighted toward a longer, unhurried wander.",
    preferredTraits: ["outdoor", "active", "atmospheric"],
  },
  {
    id: "tonight",
    label: "Tonight",
    shortLabel: "TONIGHT",
    cue: "Evening-friendly signals for the next chapter of the city.",
    preferredTraits: ["night-friendly", "social", "experimental"],
  },
  {
    id: "culture",
    label: "Culture",
    shortLabel: "CULTURE",
    cue: "Art, architecture, and history arranged as a city conversation.",
    preferredTraits: ["art-led", "architectural", "historic"],
  },
  {
    id: "active",
    label: "Active",
    shortLabel: "ACTIVE",
    cue: "Routes and landscapes that reward movement over arrival.",
    preferredTraits: ["active", "outdoor", "local"],
  },
  {
    id: "surprise",
    label: "Surprise",
    shortLabel: "SURPRISE",
    cue: "One strong place held just outside the obvious path.",
    preferredTraits: ["unexpected", "local", "experimental"],
  },
];

export function getDiscoveryLens(id: LensId): DiscoveryLens {
  return DISCOVERY_LENSES.find((lens) => lens.id === id) ?? DISCOVERY_LENSES[0];
}
