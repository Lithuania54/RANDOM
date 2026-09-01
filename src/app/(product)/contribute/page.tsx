import Link from "next/link";

import { AuthShell } from "@/features/auth/auth-shell";
import { requireCurrentAccount } from "@/features/auth/authorization";

import styles from "@/features/auth/auth.module.css";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function ContributePage() {
  const account = await requireCurrentAccount("/contribute");

  return (
    <AuthShell
      eyebrow="Protected route proof"
      title="Contribution begins later."
      introduction="The server verified this session before rendering. Submission, review, voting, and moderation interfaces remain Stage 10 work."
      footer={<Link href="/explore">Return to Explore</Link>}
    >
      <p className={styles.notice} data-protected-access="granted">
        Signed in as {account.displayName}. This intentional boundary proves authorization
        without pretending the contribution product exists.
      </p>
      <Link className={styles.textAction} href="/account">
        Open account
      </Link>
    </AuthShell>
  );
}
