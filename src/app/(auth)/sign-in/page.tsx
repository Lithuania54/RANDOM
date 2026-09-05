import Link from "next/link";
import { redirect } from "next/navigation";

import { SignInForm } from "@/features/auth/auth-forms";
import { AuthShell } from "@/features/auth/auth-shell";
import { getCurrentAccount } from "@/features/auth/authorization";
import { getSafeReturnPath } from "@/features/auth/safe-return-path";

export const dynamic = "force-dynamic";
export const revalidate = 0;

interface SignInPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function SignInPage({ searchParams }: SignInPageProps) {
  const params = await searchParams;
  const returnValue = Array.isArray(params.returnTo) ? params.returnTo[0] : params.returnTo;
  const returnTo = getSafeReturnPath(returnValue);
  const account = await getCurrentAccount();
  if (account) redirect(returnTo);

  return (
    <AuthShell
      eyebrow="Welcome back"
      title="Return to the city."
      introduction="Sign in to reach your account and authenticated contribution boundary. Vilnius Explore remains open without an account."
      footer={
        <>
          <span>
            New here?{" "}
            <Link href={`/sign-up?returnTo=${encodeURIComponent(returnTo)}`}>
              Create an account
            </Link>
          </span>
          <Link href="/forgot-password">Forgot password?</Link>
        </>
      }
    >
      <SignInForm returnTo={returnTo} />
    </AuthShell>
  );
}
