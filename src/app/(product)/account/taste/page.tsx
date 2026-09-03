import { requireCurrentAccount } from "@/features/auth/authorization";
import { OnboardingExperience } from "@/features/onboarding/onboarding-experience";
import { loadCurrentOnboardingSnapshot } from "@/features/onboarding/onboarding-server";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function AccountTastePage() {
  await requireCurrentAccount("/account/taste");
  const snapshot = await loadCurrentOnboardingSnapshot();
  if (!snapshot) return null;

  return <OnboardingExperience initialSnapshot={snapshot} accountMode />;
}
