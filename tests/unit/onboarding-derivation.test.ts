import { describe, expect, it } from "vitest";

import {
  ONBOARDING_DEFINITION,
  ONBOARDING_VERSION,
  type OnboardingAnswerKey,
} from "@/features/onboarding/onboarding-definition";
import {
  deriveOnboardingPreferences,
  replaceCurrentAnswer,
  type OnboardingAnswer,
} from "@/features/onboarding/preference-derivation";

function answer(questionId: string, answerKey: OnboardingAnswerKey): OnboardingAnswer {
  return { onboardingVersion: ONBOARDING_VERSION, questionId, answerKey };
}

describe("deterministic onboarding preference derivation", () => {
  it("returns the same sorted vector for the same answer set in any order", () => {
    const answers = [
      answer("garden-or-market", "a"),
      answer("pause-or-keep-moving", "b"),
      answer("form-or-atmosphere", "b"),
    ];
    expect(deriveOnboardingPreferences(answers)).toEqual(
      deriveOnboardingPreferences([...answers].reverse()),
    );
  });

  it("keeps every value and confidence inside the database contract", () => {
    const allA = ONBOARDING_DEFINITION.questions.map((question) =>
      answer(question.id, "a"),
    );
    const allB = ONBOARDING_DEFINITION.questions.map((question) =>
      answer(question.id, "b"),
    );
    for (const preference of [
      ...deriveOnboardingPreferences(allA),
      ...deriveOnboardingPreferences(allB),
    ]) {
      expect(preference.value).toBeGreaterThanOrEqual(-1);
      expect(preference.value).toBeLessThanOrEqual(1);
      expect(preference.confidence).toBeGreaterThanOrEqual(0);
      expect(preference.confidence).toBeLessThanOrEqual(1);
    }
  });

  it("gives one answer weak confidence and accumulates consistent evidence", () => {
    const single = deriveOnboardingPreferences([answer("garden-or-market", "a")]);
    const consistent = deriveOnboardingPreferences([
      answer("garden-or-market", "a"),
      answer("slow-hour-or-shared-energy", "a"),
    ]);
    expect(single.find((preference) => preference.trait === "quiet")?.confidence).toBe(
      0.18,
    );
    expect(
      consistent.find((preference) => preference.trait === "quiet")?.confidence,
    ).toBeGreaterThan(0.18);
  });

  it("tolerates contradiction by lowering direction and confidence consistency", () => {
    const consistent = deriveOnboardingPreferences([
      answer("garden-or-market", "a"),
      answer("slow-hour-or-shared-energy", "a"),
    ]).find((preference) => preference.trait === "quiet")!;
    const contradictory = deriveOnboardingPreferences([
      answer("garden-or-market", "a"),
      answer("slow-hour-or-shared-energy", "b"),
    ]).find((preference) => preference.trait === "quiet")!;

    expect(Math.abs(contradictory.value)).toBeLessThan(Math.abs(consistent.value));
    expect(contradictory.confidence).toBeLessThan(consistent.confidence);
    expect(contradictory.positiveEvidence).toBeGreaterThan(0);
    expect(contradictory.negativeEvidence).toBeGreaterThan(0);
  });

  it("treats a skipped question as missing evidence, not a neutral preference", () => {
    expect(deriveOnboardingPreferences([answer("garden-or-market", "skipped")])).toEqual(
      [],
    );
  });

  it("replaces a changed answer instead of incrementally retaining its old weight", () => {
    const first = replaceCurrentAnswer([], answer("garden-or-market", "a"));
    const changed = replaceCurrentAnswer(first, answer("garden-or-market", "b"));
    expect(changed).toEqual([answer("garden-or-market", "b")]);
    expect(
      deriveOnboardingPreferences(changed).find(
        (preference) => preference.trait === "quiet",
      )?.value,
    ).toBeLessThan(0);
  });

  it("rejects duplicate current answers so retries cannot double-weight a trait", () => {
    const duplicate = answer("garden-or-market", "a");
    expect(() => deriveOnboardingPreferences([duplicate, duplicate])).toThrow(
      /duplicate current answer/i,
    );
  });
});
