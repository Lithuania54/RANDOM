import Link from "next/link";

import { ExplorerDna } from "@/features/onboarding/explorer-dna";
import { deriveExplorerIdentity } from "@/features/onboarding/explorer-identity";
import {
  ONBOARDING_DEFINITION,
  ONBOARDING_VERSION,
} from "@/features/onboarding/onboarding-definition";
import {
  OnboardingIntro,
  OnboardingQuestionView,
} from "@/features/onboarding/onboarding-presentational";
import type { DerivedPreference } from "@/features/onboarding/preference-derivation";

import styles from "@/features/design-review/onboarding-review.module.css";

const identityInputs: Array<{ label: string; preferences: DerivedPreference[] }> = [
  {
    label: "Quiet + architecture",
    preferences: [pref("quiet", 0.72), pref("architectural", 0.58), pref("historic", 0.42)],
  },
  {
    label: "Outdoor + active",
    preferences: [pref("outdoor", 0.82), pref("active", 0.64), pref("unexpected", 0.35)],
  },
  {
    label: "Unexpected + local",
    preferences: [pref("unexpected", 0.84), pref("local", 0.62), pref("experimental", 0.4)],
  },
  {
    label: "Art + history",
    preferences: [
      pref("art-led", 0.76),
      pref("historic", 0.68),
      pref("architectural", 0.5),
    ],
  },
  {
    label: "Social + food",
    preferences: [pref("social", 0.8), pref("food-led", 0.62), pref("local", 0.36)],
  },
  {
    label: "Atmosphere + nuance",
    preferences: [
      pref("atmospheric", 0.82),
      pref("quiet", 0.42),
      { ...pref("unexpected", 0.18), positiveEvidence: 0.18, negativeEvidence: 0.15 },
    ],
  },
];

function pref(trait: DerivedPreference["trait"], value: number): DerivedPreference {
  return {
    trait,
    value,
    confidence: 0.48,
    evidenceCount: 3,
    positiveEvidence: value > 0 ? 0.48 : 0,
    negativeEvidence: value < 0 ? 0.48 : 0,
  };
}

export function OnboardingReview() {
  const mobileQuestion = ONBOARDING_DEFINITION.questions[1];
  return (
    <main className={styles.review}>
      <header>
        <div>
          <p>Stage 7 · development only · {ONBOARDING_VERSION}</p>
          <h1>Taste onboarding review</h1>
        </div>
        <Link href="/explore">Return to Explore</Link>
      </header>

      <section>
        <div className={styles.sectionHeader}>
          <p>01 · Entry</p>
          <h2>Context before questions</h2>
          <span>
            Production composition at desktop size. Buttons are inert in this review index.
          </span>
        </div>
        <div className={styles.frame}>
          <OnboardingIntro answeredCount={0} />
        </div>
      </section>

      <section className={styles.section}>
        <div className={styles.sectionHeader}>
          <p>02 · Full content pass</p>
          <h2>All ten comparisons</h2>
          <span>
            Question IDs, versioned trait effects, and confidence contributions appear
            outside the product composition.
          </span>
        </div>
        <div className={styles.questionGrid}>
          {ONBOARDING_DEFINITION.questions.map((question, index) => (
            <div className={styles.questionFrame} key={question.id}>
              <OnboardingQuestionView
                question={question}
                questionNumber={index + 1}
                questionCount={ONBOARDING_DEFINITION.questions.length}
                showMetadata
              />
            </div>
          ))}
        </div>
      </section>

      <section className={styles.section}>
        <div className={styles.sectionHeader}>
          <p>03 · Interaction states</p>
          <h2>Selected, skipped, resumed, failed</h2>
        </div>
        <div className={styles.stateGrid}>
          <article className={styles.stateCard}>
            <strong>Selected option</strong>
            <p>Choice A is visibly committed without relying on color alone.</p>
            <div className={styles.questionFrame}>
              <OnboardingQuestionView
                question={ONBOARDING_DEFINITION.questions[0]}
                questionNumber={1}
                questionCount={10}
                selectedKey="a"
              />
            </div>
          </article>
          <article className={styles.stateCard}>
            <strong>Skipped question</strong>
            <p>`skipped` creates no trait contribution and still advances progress.</p>
            <div className={styles.questionFrame}>
              <OnboardingQuestionView
                question={ONBOARDING_DEFINITION.questions[4]}
                questionNumber={5}
                questionCount={10}
                answerKey="skipped"
                showMetadata
              />
            </div>
          </article>
          <article className={styles.stateCard}>
            <strong>Resume</strong>
            <p>Five answers are already persisted; Start becomes Resume.</p>
            <div className={styles.frame}>
              <OnboardingIntro answeredCount={5} />
            </div>
          </article>
          <article className={styles.stateCard}>
            <strong>Error + retry</strong>
            <p>
              Earlier answers remain safe while the same operation can be retried
              idempotently.
            </p>
            <div className={styles.errorSpecimen} role="alert">
              <span>
                We could not save that choice. Your earlier answers are still safe.
              </span>
              <button type="button">Retry</button>
            </div>
          </article>
        </div>
      </section>

      <section className={styles.section}>
        <div className={styles.sectionHeader}>
          <p>04 · Explorer identities</p>
          <h2>Evidence changes the language</h2>
          <span>
            These specimens use explicit vectors solely to review identity and DNA
            rendering.
          </span>
        </div>
        <div className={styles.identityGrid}>
          {identityInputs.map(({ label, preferences }) => {
            const identity = deriveExplorerIdentity(preferences);
            return (
              <article className={styles.identityCard} key={label}>
                <strong>{identity.title}</strong>
                <p>
                  {label} · {identity.explanation}
                </p>
                <ExplorerDna identity={identity} />
              </article>
            );
          })}
        </div>
      </section>

      <section className={styles.section}>
        <div className={styles.sectionHeader}>
          <p>05 · Mobile + reduced motion</p>
          <h2>390 × 844 composition</h2>
          <span>
            The same semantic buttons stack without swipe. Global reduced-motion rules
            remove image and choice transitions.
          </span>
        </div>
        <div className={styles.mobileFrame}>
          <OnboardingQuestionView
            question={mobileQuestion}
            questionNumber={2}
            questionCount={10}
            selectedKey="b"
          />
        </div>
      </section>
    </main>
  );
}
