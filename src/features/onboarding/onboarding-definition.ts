import { DISCOVERY_TRAITS, type DiscoveryTrait } from "@/features/discoveries/discovery";

export const ONBOARDING_VERSION = "vilnius-taste-v1";

export const ONBOARDING_ANSWER_KEYS = ["a", "middle", "b", "skipped"] as const;

export type OnboardingAnswerKey = (typeof ONBOARDING_ANSWER_KEYS)[number];
export type OnboardingQuestionType = "visual" | "context" | "spectrum" | "priority";

export interface OnboardingMedia {
  src: string;
  alt: string;
  credit: string;
  license: string;
  sourceUrl: string;
  objectPosition?: string;
}

export interface OnboardingTraitEffect {
  trait: DiscoveryTrait;
  value: number;
  confidence: number;
}

export interface OnboardingOption {
  key: Exclude<OnboardingAnswerKey, "skipped">;
  label: string;
  detail: string;
  effects: OnboardingTraitEffect[];
  media?: OnboardingMedia;
}

export interface OnboardingQuestion {
  id: string;
  type: OnboardingQuestionType;
  prompt: string;
  context: string;
  options: OnboardingOption[];
  skippable: true;
  rationale: string;
}

export interface OnboardingDefinition {
  version: string;
  questions: OnboardingQuestion[];
}

const media = {
  bernardine: {
    src: "/images/editorial-earth/bernardine-garden.jpg",
    alt: "The Vilnia River passing through Bernardine Garden",
    credit: "August5221 / Wikimedia Commons",
    license: "CC0",
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:Vilnios_up%C4%97s_atkarpa_Bernardin%C5%B3_sode_Vilniuje.jpg",
    objectPosition: "50% 54%",
  },
  hales: {
    src: "/images/editorial-earth/hales-market.jpg",
    alt: "The historic Halės Market building",
    credit: "holmsius / Wikimedia Commons",
    license: "CC BY 3.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Hales_Market_-_panoramio.jpg",
  },
  lukiskes: {
    src: "/images/editorial-earth/lukiskes-prison.jpg",
    alt: "The brick exterior of Lukiškės Prison",
    credit: "Juliux / Wikimedia Commons",
    license: "CC BY-SA 3.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Luki%C5%A1k%C4%97s_Prison.jpg",
    objectPosition: "50% 48%",
  },
  mo: {
    src: "/images/editorial-earth/mo-museum.jpg",
    alt: "The white geometric exterior of MO Museum",
    credit: "Felix Winkelnkemper / Wikimedia Commons",
    license: "CC BY 2.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Mo_Museum,_Vilnius.jpg",
  },
  nationalGallery: {
    src: "/images/editorial-earth/national-gallery.jpg",
    alt: "The National Gallery of Art in Vilnius",
    credit: "Šarūnas Burdulis / Wikimedia Commons",
    license: "CC BY-SA 2.0",
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:EU_flags_next_to_national_art_gallery,_Vilnius,_Lithuania_presidency.jpg",
  },
  uzupis: {
    src: "/images/editorial-earth/uzupis-art-incubator.jpg",
    alt: "The entrance to Užupis Art Incubator",
    credit: "Umnik / Wikimedia Commons",
    license: "CC0 1.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Uzhupis_art_incubator.JPG",
    objectPosition: "50% 48%",
  },
} satisfies Record<string, OnboardingMedia>;

export const ONBOARDING_DEFINITION: OnboardingDefinition = {
  version: ONBOARDING_VERSION,
  questions: [
    {
      id: "side-street-or-landmark",
      type: "visual",
      prompt: "Which discovery would pull you in first?",
      context: "You have one unplanned afternoon in Vilnius.",
      options: [
        {
          key: "a",
          label: "The place behind the side street",
          detail: "A little harder to spot, with room for surprise.",
          media: media.uzupis,
          effects: [
            { trait: "unexpected", value: 0.42, confidence: 0.18 },
            { trait: "local", value: 0.22, confidence: 0.1 },
            { trait: "experimental", value: 0.14, confidence: 0.06 },
          ],
        },
        {
          key: "b",
          label: "The landmark worth knowing",
          detail: "A clear city reference with a strong point of view.",
          media: media.mo,
          effects: [
            { trait: "unexpected", value: -0.3, confidence: 0.15 },
            { trait: "architectural", value: 0.34, confidence: 0.15 },
            { trait: "art-led", value: 0.18, confidence: 0.08 },
          ],
        },
      ],
      skippable: true,
      rationale:
        "Separates appetite for less-obvious places from established city anchors.",
    },
    {
      id: "garden-or-market",
      type: "visual",
      prompt: "Where would you rather lose track of time?",
      context: "Both are nearby, and you have nowhere else to be.",
      options: [
        {
          key: "a",
          label: "A path beside the water",
          detail: "Trees, small details, and enough space to slow down.",
          media: media.bernardine,
          effects: [
            { trait: "quiet", value: 0.42, confidence: 0.18 },
            { trait: "outdoor", value: 0.28, confidence: 0.12 },
            { trait: "social", value: -0.2, confidence: 0.09 },
          ],
        },
        {
          key: "b",
          label: "A market full of small decisions",
          detail: "Conversation, movement, and something good to taste.",
          media: media.hales,
          effects: [
            { trait: "quiet", value: -0.34, confidence: 0.16 },
            { trait: "social", value: 0.38, confidence: 0.17 },
            { trait: "food-led", value: 0.2, confidence: 0.08 },
          ],
        },
      ],
      skippable: true,
      rationale: "Tests calm open-air attention against shared market energy.",
    },
    {
      id: "old-walls-or-new-lines",
      type: "visual",
      prompt: "Which building would you walk toward?",
      context: "You can enter only one before it closes.",
      options: [
        {
          key: "a",
          label: "Walls carrying a difficult past",
          detail: "Material history and a mood you can feel before entering.",
          media: media.lukiskes,
          effects: [
            { trait: "historic", value: 0.4, confidence: 0.17 },
            { trait: "atmospheric", value: 0.28, confidence: 0.12 },
            { trait: "architectural", value: 0.14, confidence: 0.06 },
          ],
        },
        {
          key: "b",
          label: "A precise contemporary space",
          detail: "Current art framed by deliberate architecture.",
          media: media.nationalGallery,
          effects: [
            { trait: "art-led", value: 0.38, confidence: 0.16 },
            { trait: "architectural", value: 0.3, confidence: 0.13 },
            { trait: "historic", value: -0.14, confidence: 0.06 },
          ],
        },
      ],
      skippable: true,
      rationale:
        "Distinguishes material history and atmosphere from contemporary art context.",
    },
    {
      id: "curated-or-unfolding",
      type: "visual",
      prompt: "How would you rather meet the city’s art?",
      context: "There is time for one focused visit.",
      options: [
        {
          key: "a",
          label: "A carefully edited museum visit",
          detail: "A clear sequence, considered context, and time to look closely.",
          media: media.mo,
          effects: [
            { trait: "art-led", value: 0.36, confidence: 0.16 },
            { trait: "architectural", value: 0.18, confidence: 0.08 },
            { trait: "unexpected", value: -0.14, confidence: 0.06 },
          ],
        },
        {
          key: "b",
          label: "Work that spills into its surroundings",
          detail: "Follow what catches your eye and make your own sequence.",
          media: media.uzupis,
          effects: [
            { trait: "unexpected", value: 0.36, confidence: 0.16 },
            { trait: "local", value: 0.2, confidence: 0.09 },
            { trait: "experimental", value: 0.18, confidence: 0.07 },
          ],
        },
      ],
      skippable: true,
      rationale:
        "Tests preference for curated structure against self-directed cultural wandering.",
    },
    {
      id: "nearby-or-detour",
      type: "context",
      prompt: "One excellent place is close. Another sounds stranger.",
      context: "What usually wins when the second means crossing the city?",
      options: [
        {
          key: "a",
          label: "Stay nearby and go deeper",
          detail: "Use the time inside one strong place instead of getting there.",
          effects: [
            { trait: "unexpected", value: -0.22, confidence: 0.11 },
            { trait: "quiet", value: 0.12, confidence: 0.05 },
          ],
        },
        {
          key: "b",
          label: "Make the detour",
          detail: "The unusual setting is worth a longer approach.",
          effects: [
            { trait: "unexpected", value: 0.42, confidence: 0.18 },
            { trait: "active", value: 0.14, confidence: 0.06 },
          ],
        },
      ],
      skippable: true,
      rationale:
        "Adds durable novelty and detour appetite without storing a temporary mood.",
    },
    {
      id: "slow-hour-or-shared-energy",
      type: "context",
      prompt: "Your first free hour tends to become…",
      context: "Choose the version you return to most often.",
      options: [
        {
          key: "a",
          label: "A slow place with room to notice",
          detail: "One view, one walk, and no need to fill the silence.",
          effects: [
            { trait: "quiet", value: 0.4, confidence: 0.18 },
            { trait: "social", value: -0.2, confidence: 0.09 },
            { trait: "atmospheric", value: 0.14, confidence: 0.06 },
          ],
        },
        {
          key: "b",
          label: "A place already gathering energy",
          detail: "People, movement, and the chance to join what is happening.",
          effects: [
            { trait: "social", value: 0.4, confidence: 0.18 },
            { trait: "active", value: 0.18, confidence: 0.08 },
            { trait: "quiet", value: -0.3, confidence: 0.14 },
          ],
        },
      ],
      skippable: true,
      rationale: "Repeats the quiet/social dimension in a different durable context.",
    },
    {
      id: "inside-or-outside",
      type: "spectrum",
      prompt: "Where does a good city day usually unfold?",
      context: "Not today specifically—think about your usual rhythm.",
      options: [
        {
          key: "a",
          label: "Mostly inside",
          detail: "Rooms, exhibits, and places with a defined threshold.",
          effects: [{ trait: "outdoor", value: -0.42, confidence: 0.18 }],
        },
        {
          key: "middle",
          label: "A useful mix",
          detail: "The setting matters more than whether it has a roof.",
          effects: [{ trait: "outdoor", value: 0, confidence: 0.08 }],
        },
        {
          key: "b",
          label: "Mostly outside",
          detail: "Streets, gardens, viewpoints, and open-air routes.",
          effects: [{ trait: "outdoor", value: 0.42, confidence: 0.18 }],
        },
      ],
      skippable: true,
      rationale: "Calibrates the corpus's well-supported outdoor dimension directly.",
    },
    {
      id: "pause-or-keep-moving",
      type: "spectrum",
      prompt: "When exploring, what pace feels natural?",
      context: "Imagine a few open hours with comfortable weather.",
      options: [
        {
          key: "a",
          label: "Pause and look closely",
          detail: "Fewer stops, more attention inside each one.",
          effects: [
            { trait: "active", value: -0.36, confidence: 0.16 },
            { trait: "quiet", value: 0.16, confidence: 0.07 },
          ],
        },
        {
          key: "middle",
          label: "Change pace as I go",
          detail: "A long pause can sit inside an active route.",
          effects: [
            { trait: "active", value: 0, confidence: 0.08 },
            { trait: "quiet", value: 0, confidence: 0.05 },
          ],
        },
        {
          key: "b",
          label: "Keep moving",
          detail: "The route itself is part of the discovery.",
          effects: [
            { trait: "active", value: 0.4, confidence: 0.18 },
            { trait: "outdoor", value: 0.12, confidence: 0.05 },
          ],
        },
      ],
      skippable: true,
      rationale:
        "Measures physical exploration appetite without asking for a fitness identity.",
    },
    {
      id: "form-or-atmosphere",
      type: "priority",
      prompt: "What makes a place stay with you?",
      context: "Both are good. Which detail do you mention first afterward?",
      options: [
        {
          key: "a",
          label: "The way it was built",
          detail: "Proportion, material, light, and the city around it.",
          effects: [
            { trait: "architectural", value: 0.42, confidence: 0.18 },
            { trait: "atmospheric", value: -0.12, confidence: 0.05 },
          ],
        },
        {
          key: "b",
          label: "The feeling of being there",
          detail: "Sound, texture, weather, and a mood that is hard to summarize.",
          effects: [
            { trait: "atmospheric", value: 0.4, confidence: 0.17 },
            { trait: "architectural", value: -0.12, confidence: 0.05 },
          ],
        },
      ],
      skippable: true,
      rationale: "Separates formal architectural sensitivity from broader atmosphere.",
    },
    {
      id: "history-or-experiment",
      type: "context",
      prompt: "Two doors are open. Which story do you follow?",
      context: "One explains what shaped the city; the other tests what it could become.",
      options: [
        {
          key: "a",
          label: "The story already written into the place",
          detail: "Objects, scars, and details that make the past tangible.",
          effects: [
            { trait: "historic", value: 0.4, confidence: 0.18 },
            { trait: "experimental", value: -0.14, confidence: 0.06 },
          ],
        },
        {
          key: "b",
          label: "The experiment still taking shape",
          detail: "New work, unfinished edges, and ideas without a settled answer.",
          effects: [
            { trait: "experimental", value: 0.3, confidence: 0.12 },
            { trait: "art-led", value: 0.22, confidence: 0.1 },
            { trait: "historic", value: -0.16, confidence: 0.07 },
          ],
        },
      ],
      skippable: true,
      rationale:
        "Adds a bounded supporting signal for history versus experimental culture.",
    },
  ],
};

const questionIdPattern = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;
const traitKeys = new Set<string>(DISCOVERY_TRAITS);
const answerKeys = new Set<string>(ONBOARDING_ANSWER_KEYS);

export function validateOnboardingDefinition(
  definition: OnboardingDefinition,
): OnboardingDefinition {
  if (
    !definition.version.trim() ||
    definition.questions.length < 8 ||
    definition.questions.length > 12
  ) {
    throw new Error("Onboarding requires a version and 8–12 questions.");
  }

  const questionIds = new Set<string>();
  for (const question of definition.questions) {
    if (!questionIdPattern.test(question.id) || questionIds.has(question.id)) {
      throw new Error(`Invalid or duplicate onboarding question: ${question.id}`);
    }
    questionIds.add(question.id);

    const keys = new Set(question.options.map((option) => option.key));
    if (!keys.has("a") || !keys.has("b") || keys.size !== question.options.length) {
      throw new Error(`${question.id} must have unique A and B options.`);
    }
    if (question.type !== "spectrum" && keys.has("middle")) {
      throw new Error(`${question.id} may use a middle option only as a spectrum.`);
    }

    for (const option of question.options) {
      if (!answerKeys.has(option.key) || !option.label.trim() || !option.detail.trim()) {
        throw new Error(`${question.id} contains an invalid option.`);
      }
      for (const effect of option.effects) {
        if (
          !traitKeys.has(effect.trait) ||
          !Number.isFinite(effect.value) ||
          effect.value < -1 ||
          effect.value > 1 ||
          !Number.isFinite(effect.confidence) ||
          effect.confidence <= 0 ||
          effect.confidence > 1
        ) {
          throw new Error(`${question.id}.${option.key} contains an invalid trait effect.`);
        }
      }
      if (
        option.media &&
        (!URL.canParse(option.media.sourceUrl) || !option.media.alt.trim())
      ) {
        throw new Error(`${question.id}.${option.key} contains invalid media metadata.`);
      }
    }
  }

  return definition;
}

export function getOnboardingQuestion(questionId: string): OnboardingQuestion | null {
  return (
    ONBOARDING_DEFINITION.questions.find((question) => question.id === questionId) ?? null
  );
}

export function isValidOnboardingAnswer(
  question: OnboardingQuestion,
  answerKey: string,
): answerKey is OnboardingAnswerKey {
  return (
    answerKey === "skipped" || question.options.some((option) => option.key === answerKey)
  );
}

validateOnboardingDefinition(ONBOARDING_DEFINITION);
