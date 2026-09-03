"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";

import {
  beginOnboardingAction,
  resetOnboardingAction,
  saveOnboardingAnswerAction,
  skipOnboardingAction,
} from "@/features/onboarding/onboarding-actions";
import type {
  OnboardingActionResult,
  OnboardingMutationInput,
  OnboardingSnapshot,
  SaveOnboardingAnswerInput,
} from "@/features/onboarding/onboarding-contract";
import {
  ONBOARDING_DEFINITION,
  ONBOARDING_VERSION,
  type OnboardingAnswerKey,
} from "@/features/onboarding/onboarding-definition";
import {
  OnboardingIntro,
  OnboardingQuestionView,
  OnboardingResult,
} from "@/features/onboarding/onboarding-presentational";

import styles from "@/features/onboarding/onboarding.module.css";

type PendingIntent =
  | { kind: "start"; input: OnboardingMutationInput }
  | { kind: "answer"; input: SaveOnboardingAnswerInput }
  | { kind: "skip"; input: OnboardingMutationInput }
  | { kind: "reset"; input: OnboardingMutationInput };

function operationInput(revision: number): OnboardingMutationInput {
  return {
    version: ONBOARDING_VERSION,
    expectedRevision: revision,
    operationId: crypto.randomUUID(),
  };
}

function questionIndexForSnapshot(snapshot: OnboardingSnapshot): number {
  const requested = ONBOARDING_DEFINITION.questions.findIndex(
    (question) => question.id === snapshot.currentQuestionId,
  );
  if (requested >= 0) return requested;
  const answered = new Set(snapshot.answers.map((answer) => answer.questionId));
  const firstUnanswered = ONBOARDING_DEFINITION.questions.findIndex(
    (question) => !answered.has(question.id),
  );
  return firstUnanswered >= 0 ? firstUnanswered : 0;
}

export function OnboardingExperience({
  initialSnapshot,
  accountMode = false,
}: {
  initialSnapshot: OnboardingSnapshot;
  accountMode?: boolean;
}) {
  const router = useRouter();
  const [snapshot, setSnapshot] = useState(initialSnapshot);
  const [view, setView] = useState<"intro" | "question" | "result">(
    initialSnapshot.state === "completed"
      ? "result"
      : initialSnapshot.state === "in_progress"
        ? "question"
        : "intro",
  );
  const [questionIndex, setQuestionIndex] = useState(() =>
    questionIndexForSnapshot(initialSnapshot),
  );
  const [selectedKey, setSelectedKey] = useState<OnboardingAnswerKey | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [pendingIntent, setPendingIntent] = useState<PendingIntent | null>(null);
  const [confirmingReset, setConfirmingReset] = useState(false);
  const [revising, setRevising] = useState(false);
  const [isPending, startTransition] = useTransition();

  const currentQuestion = ONBOARDING_DEFINITION.questions[questionIndex];
  const currentAnswer = useMemo(
    () => snapshot.answers.find((answer) => answer.questionId === currentQuestion?.id),
    [currentQuestion?.id, snapshot.answers],
  );

  function applyResult(result: OnboardingActionResult, intent: PendingIntent) {
    if (result.status === "error") {
      if (result.snapshot) {
        setSnapshot(result.snapshot);
        setQuestionIndex(questionIndexForSnapshot(result.snapshot));
      }
      setMessage(result.message);
      return;
    }

    setSnapshot(result.snapshot);
    setMessage(null);
    setSelectedKey(null);
    setPendingIntent(null);
    if (intent.kind === "skip") {
      router.push("/explore");
      return;
    }
    if (intent.kind === "reset") {
      setConfirmingReset(false);
      setRevising(false);
      setView("intro");
      setQuestionIndex(0);
      return;
    }
    if (intent.kind === "start") {
      setQuestionIndex(questionIndexForSnapshot(result.snapshot));
      setView("question");
      return;
    }
    if (result.snapshot.state === "completed") {
      if (revising && questionIndex < ONBOARDING_DEFINITION.questions.length - 1) {
        setQuestionIndex((index) => index + 1);
        setView("question");
      } else {
        setRevising(false);
        setView("result");
      }
    } else {
      setQuestionIndex(questionIndexForSnapshot(result.snapshot));
      setView("question");
    }
  }

  function execute(intent: PendingIntent) {
    setPendingIntent(intent);
    setMessage(null);
    startTransition(async () => {
      try {
        const result =
          intent.kind === "start"
            ? await beginOnboardingAction(intent.input)
            : intent.kind === "answer"
              ? await saveOnboardingAnswerAction(intent.input)
              : intent.kind === "skip"
                ? await skipOnboardingAction(intent.input)
                : await resetOnboardingAction(intent.input);
        applyResult(result, intent);
      } catch {
        setMessage(
          "The connection ended before we received confirmation. Retry safely with the same update.",
        );
      }
    });
  }

  function startOrResume() {
    execute({ kind: "start", input: operationInput(snapshot.revision) });
  }

  function choose(answerKey: OnboardingAnswerKey) {
    if (!currentQuestion) return;
    setSelectedKey(answerKey);
    execute({
      kind: "answer",
      input: {
        ...operationInput(snapshot.revision),
        questionId: currentQuestion.id,
        answerKey,
      },
    });
  }

  function skipAll() {
    execute({ kind: "skip", input: operationInput(snapshot.revision) });
  }

  function revise() {
    setRevising(true);
    setQuestionIndex(0);
    execute({ kind: "start", input: operationInput(snapshot.revision) });
  }

  function reset() {
    if (!confirmingReset) {
      setConfirmingReset(true);
      return;
    }
    execute({ kind: "reset", input: operationInput(snapshot.revision) });
  }

  return (
    <main className={styles.shell} data-account-mode={accountMode}>
      {message ? (
        <div className={styles.errorBanner} role="alert">
          <span>{message}</span>
          {pendingIntent ? (
            <button
              type="button"
              onClick={() => execute(pendingIntent)}
              disabled={isPending}
            >
              Retry
            </button>
          ) : null}
        </div>
      ) : null}

      {view === "intro" ? (
        <OnboardingIntro
          answeredCount={snapshot.answers.length}
          onStart={startOrResume}
          onSkip={skipAll}
          pending={isPending}
          staleVersion={!snapshot.versionIsCurrent}
        />
      ) : null}

      {view === "question" && currentQuestion ? (
        <OnboardingQuestionView
          question={currentQuestion}
          questionNumber={questionIndex + 1}
          questionCount={ONBOARDING_DEFINITION.questions.length}
          answerKey={currentAnswer?.answerKey}
          selectedKey={selectedKey}
          pending={isPending}
          onChoose={choose}
          onBack={
            questionIndex > 0
              ? () => {
                  setSelectedKey(null);
                  setQuestionIndex((index) => index - 1);
                }
              : revising ||
                  snapshot.answers.length === ONBOARDING_DEFINITION.questions.length
                ? () => {
                    setRevising(false);
                    setView("result");
                  }
                : undefined
          }
          onLeave={() => router.push(accountMode ? "/account" : "/explore")}
          onSkipAll={
            revising
              ? () => {
                  setRevising(false);
                  setView("result");
                }
              : skipAll
          }
          finishLabel={revising ? "Done reviewing" : "Finish later"}
        />
      ) : null}

      {view === "result" ? (
        <>
          <OnboardingResult
            identity={snapshot.identity}
            onRevise={revise}
            onReset={accountMode ? reset : undefined}
            pending={isPending}
            accountMode={accountMode}
          />
          {confirmingReset ? (
            <div
              className={styles.resetConfirmation}
              role="group"
              aria-labelledby="reset-title"
            >
              <strong id="reset-title">Reset this calibration?</strong>
              <p>
                Current answers and onboarding-derived preferences will be removed. Private
                history remains for audit; future behavior evidence is untouched.
              </p>
              <div>
                <button type="button" onClick={reset} disabled={isPending}>
                  Yes, reset
                </button>
                <button
                  className={styles.textButton}
                  type="button"
                  onClick={() => setConfirmingReset(false)}
                  disabled={isPending}
                >
                  Keep profile
                </button>
              </div>
            </div>
          ) : null}
        </>
      ) : null}
    </main>
  );
}
