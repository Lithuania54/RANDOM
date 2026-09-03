"use client";

import Image from "next/image";
import Link from "next/link";

import { ExplorerDna } from "@/features/onboarding/explorer-dna";
import type { ExplorerIdentity } from "@/features/onboarding/explorer-identity";
import type {
  OnboardingAnswerKey,
  OnboardingQuestion,
} from "@/features/onboarding/onboarding-definition";

import styles from "@/features/onboarding/onboarding.module.css";

export function OnboardingIntro({
  answeredCount,
  onStart,
  onSkip,
  pending = false,
  staleVersion = false,
}: {
  answeredCount: number;
  onStart?: () => void;
  onSkip?: () => void;
  pending?: boolean;
  staleVersion?: boolean;
}) {
  const hasProgress = answeredCount > 0;
  return (
    <section className={styles.intro} data-onboarding-view="intro">
      <div className={styles.introImages} aria-hidden="true">
        <Image
          src="/images/editorial-earth/bernardine-garden.jpg"
          alt=""
          fill
          priority
          sizes="(max-width: 760px) 100vw, 58vw"
        />
        <Image
          src="/images/editorial-earth/uzupis-art-incubator.jpg"
          alt=""
          fill
          priority
          sizes="(max-width: 760px) 54vw, 26vw"
        />
        <span>VILNIUS · YOUR WAY THROUGH</span>
      </div>
      <div className={styles.introCopy}>
        <p className={styles.eyebrow}>Taste calibration</p>
        <h1>Make Vilnius yours.</h1>
        <p>
          Ten quick choices will teach the city what to bring forward—not what box to put
          you in.
        </p>
        {staleVersion ? (
          <p className={styles.versionNotice} role="status">
            The question set has changed since your last visit. Your earlier evidence is
            preserved; this version starts a fresh current profile.
          </p>
        ) : null}
        {hasProgress ? (
          <p className={styles.resumeNote}>{answeredCount} choices are already saved.</p>
        ) : null}
        <div className={styles.introActions}>
          <button type="button" onClick={onStart} disabled={pending || !onStart}>
            {hasProgress ? "Resume" : "Start"}
          </button>
          <button
            className={styles.textButton}
            type="button"
            onClick={onSkip}
            disabled={pending || !onSkip}
          >
            Skip for now
          </button>
        </div>
        <small>About 90 seconds · every question is optional</small>
      </div>
    </section>
  );
}

export function OnboardingQuestionView({
  question,
  questionNumber,
  questionCount,
  answerKey,
  selectedKey,
  pending = false,
  onChoose,
  onBack,
  onLeave,
  onSkipAll,
  finishLabel = "Finish later",
  showMetadata = false,
}: {
  question: OnboardingQuestion;
  questionNumber: number;
  questionCount: number;
  answerKey?: OnboardingAnswerKey;
  selectedKey?: OnboardingAnswerKey | null;
  pending?: boolean;
  onChoose?: (answerKey: OnboardingAnswerKey) => void;
  onBack?: () => void;
  onLeave?: () => void;
  onSkipAll?: () => void;
  finishLabel?: string;
  showMetadata?: boolean;
}) {
  const visibleSelection = selectedKey ?? answerKey;
  return (
    <section
      className={styles.question}
      data-onboarding-view="question"
      data-question-type={question.type}
      data-question-id={question.id}
    >
      <header className={styles.questionHeader}>
        <Link className={styles.wordmark} href="/explore">
          Near / Elsewhere
        </Link>
        <div
          className={styles.progress}
          aria-label={`Question ${questionNumber} of ${questionCount}`}
        >
          <span>
            {questionNumber} of {questionCount}
          </span>
          <i
            style={{ "--progress": questionNumber / questionCount } as React.CSSProperties}
          />
        </div>
        <button
          className={styles.headerLeave}
          type="button"
          onClick={onLeave}
          disabled={!onLeave}
        >
          Leave
        </button>
      </header>

      <div className={styles.questionCopy}>
        <p>{question.context}</p>
        <h1>{question.prompt}</h1>
      </div>

      <div className={styles.options} data-option-count={question.options.length}>
        {question.options.map((option) => (
          <button
            className={styles.option}
            type="button"
            key={option.key}
            onClick={() => onChoose?.(option.key)}
            disabled={pending || !onChoose}
            aria-pressed={visibleSelection === option.key}
            data-answer={option.key}
            data-selected={visibleSelection === option.key}
          >
            {option.media ? (
              <span className={styles.optionMedia}>
                <Image
                  src={option.media.src}
                  alt={option.media.alt}
                  fill
                  priority={questionNumber <= 2}
                  sizes="(max-width: 760px) 100vw, 48vw"
                  style={{ objectPosition: option.media.objectPosition }}
                />
                <small>
                  {option.media.credit} · {option.media.license}
                </small>
              </span>
            ) : (
              <span className={styles.optionMark} aria-hidden="true">
                {option.key === "a" ? "A" : option.key === "b" ? "B" : "—"}
              </span>
            )}
            <span className={styles.optionCopy}>
              <small>
                {option.key === "middle"
                  ? "Between the two"
                  : `Option ${option.key.toUpperCase()}`}
              </small>
              <strong>{option.label}</strong>
              <span>{option.detail}</span>
            </span>
          </button>
        ))}
      </div>

      <footer className={styles.questionFooter}>
        <button
          className={styles.textButton}
          type="button"
          onClick={onBack}
          disabled={!onBack || pending}
        >
          Back
        </button>
        <button
          className={styles.textButton}
          type="button"
          onClick={() => onChoose?.("skipped")}
          disabled={pending || !onChoose}
          data-answer="skipped"
        >
          Skip this question
        </button>
        <button
          className={styles.textButton}
          type="button"
          onClick={onSkipAll}
          disabled={!onSkipAll || pending}
        >
          {finishLabel}
        </button>
      </footer>

      {showMetadata ? (
        <aside className={styles.devMetadata}>
          <strong>{question.id}</strong>
          <span>{question.type}</span>
          {question.options.map((option) => (
            <code key={option.key}>
              {option.key}:{" "}
              {option.effects
                .map(
                  (effect) =>
                    `${effect.trait} ${effect.value > 0 ? "+" : ""}${effect.value} / c${effect.confidence}`,
                )
                .join(" · ")}
            </code>
          ))}
        </aside>
      ) : null}
    </section>
  );
}

export function OnboardingResult({
  identity,
  onRevise,
  onReset,
  pending = false,
  accountMode = false,
}: {
  identity: ExplorerIdentity;
  onRevise?: () => void;
  onReset?: () => void;
  pending?: boolean;
  accountMode?: boolean;
}) {
  return (
    <section className={styles.result} data-onboarding-view="result">
      <header>
        <Link className={styles.wordmark} href="/explore">
          Near / Elsewhere
        </Link>
        <span>Taste profile · private</span>
      </header>
      <div className={styles.resultGrid}>
        <div className={styles.resultCopy}>
          <p className={styles.eyebrow}>Your current Explorer identity</p>
          <h1>{identity.title}</h1>
          <p>{identity.explanation}</p>
          {identity.nuances.length ? (
            <ul className={styles.nuances}>
              {identity.nuances.map((nuance) => (
                <li key={nuance}>{nuance}</li>
              ))}
            </ul>
          ) : null}
          <p className={styles.honestyNote}>
            This summary describes these choices, not a fixed personality. Personalized
            ranking begins in a later product stage.
          </p>
          <div className={styles.resultActions}>
            <Link href="/explore">Continue to Explore</Link>
            <button type="button" onClick={onRevise} disabled={!onRevise || pending}>
              Revise choices
            </button>
            {accountMode ? (
              <button
                className={styles.textButton}
                type="button"
                onClick={onReset}
                disabled={!onReset || pending}
              >
                Reset calibration
              </button>
            ) : null}
          </div>
        </div>
        <ExplorerDna identity={identity} />
      </div>
    </section>
  );
}
