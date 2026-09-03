import { notFound } from "next/navigation";

import { OnboardingReview } from "@/features/design-review/onboarding-review";

export default function OnboardingReviewPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return <OnboardingReview />;
}
