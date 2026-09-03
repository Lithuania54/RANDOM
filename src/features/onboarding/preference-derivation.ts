import type { DiscoveryTrait } from "@/features/discoveries/discovery";
import {
  getOnboardingQuestion,
  isValidOnboardingAnswer,
  ONBOARDING_DEFINITION,
  ONBOARDING_VERSION,
  type OnboardingAnswerKey,
} from "@/features/onboarding/onboarding-definition";

export interface OnboardingAnswer {
  onboardingVersion: string;
  questionId: string;
  answerKey: OnboardingAnswerKey;
}

export interface DerivedPreference {
  trait: DiscoveryTrait;
  value: number;
  confidence: number;
  evidenceCount: number;
  positiveEvidence: number;
  negativeEvidence: number;
}

interface PreferenceAccumulator {
  value: number;
  confidence: number;
  absoluteValue: number;
  evidenceCount: number;
  positiveEvidence: number;
  negativeEvidence: number;
}

function roundBounded(value: number, minimum: number, maximum: number): number {
  return Number(Math.min(maximum, Math.max(minimum, value)).toFixed(3));
}

export function validateOnboardingAnswer(answer: OnboardingAnswer): void {
  if (answer.onboardingVersion !== ONBOARDING_VERSION) {
    throw new Error(`Unsupported onboarding version: ${answer.onboardingVersion}`);
  }
  const question = getOnboardingQuestion(answer.questionId);
  if (!question) throw new Error(`Unknown onboarding question: ${answer.questionId}`);
  if (!isValidOnboardingAnswer(question, answer.answerKey)) {
    throw new Error(`Invalid answer ${answer.answerKey} for ${answer.questionId}`);
  }
}

export function deriveOnboardingPreferences(
  answers: readonly OnboardingAnswer[],
): DerivedPreference[] {
  const questionIds = new Set<string>();
  const accumulators = new Map<DiscoveryTrait, PreferenceAccumulator>();

  for (const answer of answers) {
    validateOnboardingAnswer(answer);
    if (questionIds.has(answer.questionId)) {
      throw new Error(`Duplicate current answer for ${answer.questionId}`);
    }
    questionIds.add(answer.questionId);
    if (answer.answerKey === "skipped") continue;

    const question = getOnboardingQuestion(answer.questionId);
    const option = question?.options.find(
      (candidate) => candidate.key === answer.answerKey,
    );
    if (!option) throw new Error(`Missing answer mapping for ${answer.questionId}`);

    for (const effect of option.effects) {
      const accumulator = accumulators.get(effect.trait) ?? {
        value: 0,
        confidence: 0,
        absoluteValue: 0,
        evidenceCount: 0,
        positiveEvidence: 0,
        negativeEvidence: 0,
      };
      accumulator.value += effect.value;
      accumulator.confidence += effect.confidence;
      accumulator.absoluteValue += Math.abs(effect.value);
      accumulator.evidenceCount += 1;
      if (effect.value > 0) accumulator.positiveEvidence += effect.confidence;
      if (effect.value < 0) accumulator.negativeEvidence += effect.confidence;
      accumulators.set(effect.trait, accumulator);
    }
  }

  return [...accumulators.entries()]
    .map(([trait, accumulator]) => {
      const consistency =
        accumulator.absoluteValue === 0
          ? 0
          : Math.abs(accumulator.value) / accumulator.absoluteValue;
      const confidence = accumulator.confidence * (0.55 + 0.45 * consistency);
      return {
        trait,
        value: roundBounded(accumulator.value, -1, 1),
        confidence: roundBounded(confidence, 0, 0.9),
        evidenceCount: accumulator.evidenceCount,
        positiveEvidence: roundBounded(accumulator.positiveEvidence, 0, 1),
        negativeEvidence: roundBounded(accumulator.negativeEvidence, 0, 1),
      };
    })
    .sort((left, right) => left.trait.localeCompare(right.trait));
}

export function replaceCurrentAnswer(
  answers: readonly OnboardingAnswer[],
  nextAnswer: OnboardingAnswer,
): OnboardingAnswer[] {
  validateOnboardingAnswer(nextAnswer);
  return [
    ...answers.filter(
      (answer) =>
        answer.onboardingVersion !== nextAnswer.onboardingVersion ||
        answer.questionId !== nextAnswer.questionId,
    ),
    nextAnswer,
  ].sort((left, right) => {
    const leftIndex = ONBOARDING_DEFINITION.questions.findIndex(
      (question) => question.id === left.questionId,
    );
    const rightIndex = ONBOARDING_DEFINITION.questions.findIndex(
      (question) => question.id === right.questionId,
    );
    return leftIndex - rightIndex;
  });
}

export function getNextUnansweredQuestionId(
  answers: readonly OnboardingAnswer[],
): string | null {
  const answered = new Set(
    answers
      .filter((answer) => answer.onboardingVersion === ONBOARDING_VERSION)
      .map((answer) => answer.questionId),
  );
  return (
    ONBOARDING_DEFINITION.questions.find((question) => !answered.has(question.id))?.id ??
    null
  );
}

export function toPersistedPreferenceProjection(
  preferences: readonly DerivedPreference[],
): Array<{ stable_key: string; value: number; confidence: number }> {
  return preferences.map(({ trait, value, confidence }) => ({
    stable_key: trait,
    value,
    confidence,
  }));
}
