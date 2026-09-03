import type { ExplorerIdentity } from "@/features/onboarding/explorer-identity";
import type {
  DerivedPreference,
  OnboardingAnswer,
} from "@/features/onboarding/preference-derivation";

export type OnboardingState = "not_started" | "in_progress" | "completed" | "skipped";

export interface OnboardingSnapshot {
  state: OnboardingState;
  storedVersion: string | null;
  versionIsCurrent: boolean;
  revision: number;
  currentQuestionId: string | null;
  completedAt: string | null;
  answers: OnboardingAnswer[];
  preferences: DerivedPreference[];
  identity: ExplorerIdentity;
}

export type OnboardingActionErrorCode =
  | "invalid_answer"
  | "invalid_request"
  | "save_failed"
  | "session_expired"
  | "stale_revision"
  | "stale_version";

export type OnboardingActionResult =
  | { status: "success"; snapshot: OnboardingSnapshot; duplicate: boolean }
  | {
      status: "error";
      code: OnboardingActionErrorCode;
      message: string;
      snapshot?: OnboardingSnapshot;
    };

export interface OnboardingMutationInput {
  version: string;
  expectedRevision: number;
  operationId: string;
}

export interface SaveOnboardingAnswerInput extends OnboardingMutationInput {
  questionId: string;
  answerKey: string;
}
