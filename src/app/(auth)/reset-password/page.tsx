import Link from "next/link";

import { ResetPasswordForm } from "@/features/auth/auth-forms";
import { AuthShell } from "@/features/auth/auth-shell";
import { getCurrentAccount } from "@/features/auth/authorization";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function ResetPasswordPage() {
  const account = await getCurrentAccount();

  return (
    <AuthShell
      eyebrow="Reset password"
      title={account ? "Choose a new key." : "The link is not ready."}
      introduction={
        account
          ? "Update the password for this verified recovery session."
          : "Open the newest recovery email in the same browser, or request another link."
      }
      footer={
        account ? (
          <Link href="/account">Return to account</Link>
        ) : (
          <Link href="/forgot-password">Request another recovery link</Link>
        )
      }
    >
      {account ? (
        <ResetPasswordForm />
      ) : (
        <p role="alert">This recovery session is invalid, expired, or already used.</p>
      )}
    </AuthShell>
  );
}
