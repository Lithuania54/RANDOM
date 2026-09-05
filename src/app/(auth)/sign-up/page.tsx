import Link from "next/link";
import { redirect } from "next/navigation";

import { SignUpForm } from "@/features/auth/auth-forms";
import { AuthShell } from "@/features/auth/auth-shell";
import { getCurrentAccount } from "@/features/auth/authorization";
import { getSafeReturnPath } from "@/features/auth/safe-return-path";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function SignUpPage({
  searchParams,
}: {
  searchParams: Promise<{ returnTo?: string | string[] }>;
}) {
  const value = (await searchParams).returnTo;
  const returnTo = getSafeReturnPath(Array.isArray(value) ? value[0] : value);
  const account = await getCurrentAccount();
  if (account) redirect(returnTo);

  return (
    <AuthShell
      eyebrow="Create an account"
      title="Keep a place in the story."
      introduction="Create the minimal identity future preferences and contributions can safely build on. Taste calibration begins later."
      footer={
        <span>
          Already registered?{" "}
          <Link href={`/sign-in?returnTo=${encodeURIComponent(returnTo)}`}>Sign in</Link>
        </span>
      }
    >
      <SignUpForm returnTo={returnTo} />
    </AuthShell>
  );
}
