import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import { deriveExplorerIdentity } from "@/features/onboarding/explorer-identity";
import {
  ONBOARDING_VERSION,
  type OnboardingAnswerKey,
} from "@/features/onboarding/onboarding-definition";
import type {
  OnboardingSnapshot,
  OnboardingState,
} from "@/features/onboarding/onboarding-contract";
import {
  deriveOnboardingPreferences,
  type OnboardingAnswer,
} from "@/features/onboarding/preference-derivation";
import type { Database } from "@/lib/supabase/database.types";
import { createSupabaseServerClient } from "@/lib/supabase/server";

type ProductSupabaseClient = SupabaseClient<Database>;

function isOnboardingState(value: string): value is OnboardingState {
  return (
    value === "not_started" ||
    value === "in_progress" ||
    value === "completed" ||
    value === "skipped"
  );
}

export async function getOnboardingSession(): Promise<{
  supabase: ProductSupabaseClient;
  userId: string;
} | null> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getClaims();
  const userId = typeof data?.claims?.sub === "string" ? data.claims.sub : null;
  if (error || !userId) return null;
  return { supabase, userId };
}

export async function loadOnboardingSnapshotForUser(
  supabase: ProductSupabaseClient,
  userId: string,
): Promise<OnboardingSnapshot> {
  const [
    { data: settings, error: settingsError },
    { data: answerRows, error: answersError },
  ] = await Promise.all([
    supabase
      .from("profile_settings")
      .select(
        "onboarding_state, onboarding_version, onboarding_question_id, onboarding_revision, onboarding_completed_at",
      )
      .eq("user_id", userId)
      .single(),
    supabase
      .from("onboarding_answers")
      .select("onboarding_version, question_id, answer_key")
      .eq("user_id", userId)
      .eq("onboarding_version", ONBOARDING_VERSION),
  ]);

  if (settingsError || !settings) {
    throw new Error("Onboarding profile settings are unavailable.");
  }
  if (answersError) throw new Error("Onboarding answers are unavailable.");
  if (!isOnboardingState(settings.onboarding_state)) {
    throw new Error("Onboarding state is invalid.");
  }

  const answers: OnboardingAnswer[] = (answerRows ?? []).map((row) => ({
    onboardingVersion: row.onboarding_version,
    questionId: row.question_id,
    answerKey: row.answer_key as OnboardingAnswerKey,
  }));
  const preferences = deriveOnboardingPreferences(answers);

  return {
    state: settings.onboarding_state,
    storedVersion: settings.onboarding_version,
    versionIsCurrent:
      settings.onboarding_version === null ||
      settings.onboarding_version === ONBOARDING_VERSION,
    revision: Number(settings.onboarding_revision),
    currentQuestionId: settings.onboarding_question_id,
    completedAt: settings.onboarding_completed_at,
    answers,
    preferences,
    identity: deriveExplorerIdentity(preferences),
  };
}

export async function loadCurrentOnboardingSnapshot(): Promise<OnboardingSnapshot | null> {
  const session = await getOnboardingSession();
  if (!session) return null;
  return loadOnboardingSnapshotForUser(session.supabase, session.userId);
}
