"use client";

import { OnboardingRouteError } from "@/features/onboarding/onboarding-route-error";

export default function AccountTasteError({ reset }: { reset: () => void }) {
  return <OnboardingRouteError reset={reset} />;
}
