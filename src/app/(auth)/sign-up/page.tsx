import Link from "next/link";
import { redirect } from "next/navigation";

import { SignUpForm } from "@/features/auth/auth-forms";
import { AuthShell } from "@/features/auth/auth-shell";
import { getCurrentAccount } from "@/features/auth/authorization";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function SignUpPage() {
  const account = await getCurrentAccount();
  if (account) redirect("/account");

  return (
    <AuthShell
      eyebrow="Create an account"
      title="Keep a place in the story."
      introduction="Create the minimal identity future preferences and contributions can safely build on. Taste calibration begins later."
      footer={
        <span>
          Already registered? <Link href="/sign-in">Sign in</Link>
        </span>
      }
    >
      <SignUpForm />
    </AuthShell>
  );
}
