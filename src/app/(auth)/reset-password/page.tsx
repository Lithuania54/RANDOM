import Link from "next/link";
import type { Metadata } from "next";
import { cookies } from "next/headers";

import { ResetPasswordForm } from "@/features/auth/auth-forms";
import { AuthShell } from "@/features/auth/auth-shell";
import { getCurrentAccount } from "@/features/auth/authorization";
import { RECOVERY_PROOF_COOKIE } from "@/features/auth/recovery-proof";

export const dynamic = "force-dynamic";
export const revalidate = 0;
export const metadata: Metadata = { title: "Reset password", robots: { index: false } };

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [account, cookieStore, params] = await Promise.all([
    getCurrentAccount(),
    cookies(),
    searchParams,
  ]);
  const rawUpdated = params.updated;
  const updateConfirmed = Boolean(
    account && (Array.isArray(rawUpdated) ? rawUpdated[0] : rawUpdated) === "1",
  );
  const recoveryVerified = Boolean(
    account && cookieStore.get(RECOVERY_PROOF_COOKIE)?.value,
  );

  if (updateConfirmed) {
    return (
      <AuthShell
        eyebrow="Reset password"
        title="Password updated."
        introduction="The one-use recovery proof has been cleared. This signed-in session can continue safely."
        footer={<Link href="/account">Return to account</Link>}
      >
        <p role="status">Password updated. You can continue exploring.</p>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      eyebrow="Reset password"
      title={recoveryVerified ? "Choose a new key." : "The link is not ready."}
      introduction={
        recoveryVerified
          ? "Update the password for this verified recovery session."
          : "Open the newest recovery email in the same browser, or request another link."
      }
      footer={
        recoveryVerified ? (
          <Link href="/account">Return to account</Link>
        ) : (
          <Link href="/forgot-password">Request another recovery link</Link>
        )
      }
    >
      {recoveryVerified ? (
        <ResetPasswordForm />
      ) : (
        <p role="alert">This recovery session is invalid, expired, or already used.</p>
      )}
    </AuthShell>
  );
}
