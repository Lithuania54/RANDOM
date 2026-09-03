"use client";

import { OnboardingRouteError } from "@/features/onboarding/onboarding-route-error";

export default function OnboardingError({ reset }: { reset: () => void }) {
  return <OnboardingRouteError reset={reset} />;
}
