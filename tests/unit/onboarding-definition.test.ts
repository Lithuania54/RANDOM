import { describe, expect, it } from "vitest";

import {
  getOnboardingQuestion,
  isValidOnboardingAnswer,
  ONBOARDING_DEFINITION,
  ONBOARDING_VERSION,
  validateOnboardingDefinition,
} from "@/features/onboarding/onboarding-definition";
import { validateOnboardingAnswer } from "@/features/onboarding/preference-derivation";

describe("versioned onboarding definition", () => {
  it("contains ten validated comparative questions across a small interaction vocabulary", () => {
    expect(validateOnboardingDefinition(ONBOARDING_DEFINITION)).toBe(ONBOARDING_DEFINITION);
    expect(ONBOARDING_DEFINITION.questions).toHaveLength(10);
    expect(
      new Set(ONBOARDING_DEFINITION.questions.map((question) => question.type)),
    ).toEqual(new Set(["visual", "context", "spectrum", "priority"]));
    expect(ONBOARDING_DEFINITION.questions.every((question) => question.skippable)).toBe(
      true,
    );
  });

  it("rejects duplicate question IDs and out-of-contract effects", () => {
    const duplicate = structuredClone(ONBOARDING_DEFINITION);
    duplicate.questions[1].id = duplicate.questions[0].id;
    expect(() => validateOnboardingDefinition(duplicate)).toThrow(/duplicate/i);

    const invalidEffect = structuredClone(ONBOARDING_DEFINITION);
    invalidEffect.questions[0].options[0].effects[0].value = 1.2;
    expect(() => validateOnboardingDefinition(invalidEffect)).toThrow(/trait effect/i);
  });

  it("validates answer keys against the specific question and current version", () => {
    const binaryQuestion = getOnboardingQuestion("garden-or-market");
    expect(binaryQuestion).not.toBeNull();
    expect(isValidOnboardingAnswer(binaryQuestion!, "a")).toBe(true);
    expect(isValidOnboardingAnswer(binaryQuestion!, "skipped")).toBe(true);
    expect(isValidOnboardingAnswer(binaryQuestion!, "middle")).toBe(false);

    expect(() =>
      validateOnboardingAnswer({
        onboardingVersion: ONBOARDING_VERSION,
        questionId: "garden-or-market",
        answerKey: "middle",
      }),
    ).toThrow(/invalid answer/i);
    expect(() =>
      validateOnboardingAnswer({
        onboardingVersion: "retired-version",
        questionId: "garden-or-market",
        answerKey: "a",
      }),
    ).toThrow(/unsupported onboarding version/i);
  });
});
