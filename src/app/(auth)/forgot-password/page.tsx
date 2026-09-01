import Link from "next/link";

import { ForgotPasswordForm } from "@/features/auth/auth-forms";
import { AuthShell } from "@/features/auth/auth-shell";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default function ForgotPasswordPage() {
  return (
    <AuthShell
      eyebrow="Account recovery"
      title="Find your way back."
      introduction="Enter the account email. For privacy, the response is the same whether or not an account exists."
      footer={<Link href="/sign-in">Return to sign in</Link>}
    >
      <ForgotPasswordForm />
    </AuthShell>
  );
}
