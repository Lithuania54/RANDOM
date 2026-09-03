"use server";

import {
  getOnboardingQuestion,
  isValidOnboardingAnswer,
  ONBOARDING_VERSION,
} from "@/features/onboarding/onboarding-definition";
import type {
  OnboardingActionErrorCode,
  OnboardingActionResult,
  OnboardingMutationInput,
  SaveOnboardingAnswerInput,
} from "@/features/onboarding/onboarding-contract";
import {
  getOnboardingSession,
  loadOnboardingSnapshotForUser,
} from "@/features/onboarding/onboarding-server";
import {
  deriveOnboardingPreferences,
  getNextUnansweredQuestionId,
  replaceCurrentAnswer,
  toPersistedPreferenceProjection,
} from "@/features/onboarding/preference-derivation";

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function validMutationInput(input: OnboardingMutationInput): boolean {
  return (
    input.version === ONBOARDING_VERSION &&
    Number.isSafeInteger(input.expectedRevision) &&
    input.expectedRevision >= 0 &&
    uuidPattern.test(input.operationId)
  );
}

function errorResult(
  code: OnboardingActionErrorCode,
  message: string,
): OnboardingActionResult {
  return { status: "error", code, message };
}

function mapDatabaseError(error: {
  code?: string;
  message?: string;
}): OnboardingActionResult {
  if (error.code === "40001" || /stale onboarding revision/i.test(error.message ?? "")) {
    return errorResult(
      "stale_revision",
      "This taste profile changed in another tab. Reload the latest answers before continuing.",
    );
  }
  if (error.code === "42501") {
    return errorResult(
      "session_expired",
      "Your session ended before this choice was saved. Sign in again to continue.",
    );
  }
  if (error.code === "22023") {
    return errorResult("invalid_request", "That onboarding update is no longer valid.");
  }
  return errorResult(
    "save_failed",
    "We could not save that choice. Your earlier answers are still safe; try again.",
  );
}

async function successSnapshot(
  session: NonNullable<Awaited<ReturnType<typeof getOnboardingSession>>>,
  duplicate: boolean,
): Promise<OnboardingActionResult> {
  return {
    status: "success",
    snapshot: await loadOnboardingSnapshotForUser(session.supabase, session.userId),
    duplicate,
  };
}

async function errorWithLatestSnapshot(
  result: OnboardingActionResult,
  session: NonNullable<Awaited<ReturnType<typeof getOnboardingSession>>>,
): Promise<OnboardingActionResult> {
  if (result.status === "success") return result;
  try {
    return {
      ...result,
      snapshot: await loadOnboardingSnapshotForUser(session.supabase, session.userId),
    };
  } catch {
    return result;
  }
}

export async function beginOnboardingAction(
  input: OnboardingMutationInput,
): Promise<OnboardingActionResult> {
  if (input.version !== ONBOARDING_VERSION) {
    return errorResult("stale_version", "This onboarding version is no longer current.");
  }
  if (!validMutationInput(input)) {
    return errorResult("invalid_request", "The onboarding request is invalid.");
  }
  const session = await getOnboardingSession();
  if (!session) {
    return errorResult("session_expired", "Sign in again to save your taste profile.");
  }

  const current = await loadOnboardingSnapshotForUser(session.supabase, session.userId);
  const currentQuestionId =
    getNextUnansweredQuestionId(current.answers) ?? current.currentQuestionId;
  const { data, error } = await session.supabase.rpc("set_onboarding_state", {
    p_current_question_id: currentQuestionId ?? "",
    p_expected_revision: input.expectedRevision,
    p_onboarding_version: ONBOARDING_VERSION,
    p_operation_id: input.operationId,
    p_state: "in_progress",
  });
  if (error) return errorWithLatestSnapshot(mapDatabaseError(error), session);
  return successSnapshot(session, data?.[0]?.was_duplicate ?? false);
}

export async function saveOnboardingAnswerAction(
  input: SaveOnboardingAnswerInput,
): Promise<OnboardingActionResult> {
  if (input.version !== ONBOARDING_VERSION) {
    return errorResult("stale_version", "This onboarding version is no longer current.");
  }
  if (!validMutationInput(input)) {
    return errorResult("invalid_request", "The onboarding request is invalid.");
  }
  const question = getOnboardingQuestion(input.questionId);
  if (!question || !isValidOnboardingAnswer(question, input.answerKey)) {
    return errorResult(
      "invalid_answer",
      "That question or answer is not part of this version.",
    );
  }
  const session = await getOnboardingSession();
  if (!session) {
    return errorResult("session_expired", "Sign in again to save your taste profile.");
  }

  const current = await loadOnboardingSnapshotForUser(session.supabase, session.userId);
  const nextAnswers = replaceCurrentAnswer(current.answers, {
    onboardingVersion: ONBOARDING_VERSION,
    questionId: input.questionId,
    answerKey: input.answerKey,
  });
  const preferences = deriveOnboardingPreferences(nextAnswers);
  const currentQuestionId = getNextUnansweredQuestionId(nextAnswers);
  const state = currentQuestionId ? "in_progress" : "completed";
  const { data, error } = await session.supabase.rpc("save_onboarding_answer", {
    p_answer_key: input.answerKey,
    p_current_question_id: currentQuestionId ?? "",
    p_expected_revision: input.expectedRevision,
    p_onboarding_version: ONBOARDING_VERSION,
    p_operation_id: input.operationId,
    p_preferences: toPersistedPreferenceProjection(preferences),
    p_question_id: input.questionId,
    p_state: state,
  });
  if (error) return errorWithLatestSnapshot(mapDatabaseError(error), session);
  return successSnapshot(session, data?.[0]?.was_duplicate ?? false);
}

export async function skipOnboardingAction(
  input: OnboardingMutationInput,
): Promise<OnboardingActionResult> {
  if (input.version !== ONBOARDING_VERSION) {
    return errorResult("stale_version", "This onboarding version is no longer current.");
  }
  if (!validMutationInput(input)) {
    return errorResult("invalid_request", "The onboarding request is invalid.");
  }
  const session = await getOnboardingSession();
  if (!session) {
    return errorResult("session_expired", "Sign in again to update onboarding.");
  }
  const current = await loadOnboardingSnapshotForUser(session.supabase, session.userId);
  const currentQuestionId =
    getNextUnansweredQuestionId(current.answers) ?? current.currentQuestionId;
  const { data, error } = await session.supabase.rpc("set_onboarding_state", {
    p_current_question_id: currentQuestionId ?? "",
    p_expected_revision: input.expectedRevision,
    p_onboarding_version: ONBOARDING_VERSION,
    p_operation_id: input.operationId,
    p_state: "skipped",
  });
  if (error) return errorWithLatestSnapshot(mapDatabaseError(error), session);
  return successSnapshot(session, data?.[0]?.was_duplicate ?? false);
}

export async function resetOnboardingAction(
  input: OnboardingMutationInput,
): Promise<OnboardingActionResult> {
  if (input.version !== ONBOARDING_VERSION || !validMutationInput(input)) {
    return errorResult("invalid_request", "The onboarding reset request is invalid.");
  }
  const session = await getOnboardingSession();
  if (!session) {
    return errorResult("session_expired", "Sign in again to reset onboarding.");
  }
  const { data, error } = await session.supabase.rpc("reset_onboarding", {
    p_expected_revision: input.expectedRevision,
    p_operation_id: input.operationId,
  });
  if (error) return errorWithLatestSnapshot(mapDatabaseError(error), session);
  return successSnapshot(session, data?.[0]?.was_duplicate ?? false);
}
