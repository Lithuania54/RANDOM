"use client";

import Link from "next/link";

import styles from "@/features/onboarding/onboarding.module.css";

export function OnboardingRouteError({ reset }: { reset: () => void }) {
  return (
    <main className={styles.routeError}>
      <p className={styles.eyebrow}>Taste profile unavailable</p>
      <h1>Your saved choices are still the source of truth.</h1>
      <p>
        This page could not read the latest private onboarding state. Retry the request or
        return to Explore; no completed answer was discarded here.
      </p>
      <div>
        <button type="button" onClick={reset}>
          Try again
        </button>
        <Link href="/explore">Return to Explore</Link>
      </div>
    </main>
  );
}
