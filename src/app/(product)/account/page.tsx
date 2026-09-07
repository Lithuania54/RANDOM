import Link from "next/link";

import { AuthShell } from "@/features/auth/auth-shell";
import { requireCurrentAccount } from "@/features/auth/authorization";
import { SignOutButton } from "@/features/auth/sign-out-button";

import styles from "@/features/auth/auth.module.css";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function AccountPage() {
  const account = await requireCurrentAccount("/account");

  return (
    <AuthShell
      eyebrow="Account"
      title={`Hello, ${account.displayName}.`}
      introduction="Your account keeps private taste calibration and authenticated contribution access. Explore remains open to everyone."
      footer={<Link href="/explore">Return to Explore</Link>}
    >
      <dl className={styles.accountList} data-auth-state="authenticated">
        <div>
          <dt>Display name</dt>
          <dd>{account.displayName}</dd>
        </div>
        <div>
          <dt>Email</dt>
          <dd>{account.email ?? "Confirmed account"}</dd>
        </div>
      </dl>
      <div className={styles.actionRow}>
        <Link className={styles.textAction} href="/account/saved">
          Saved places
        </Link>
        <Link className={styles.textAction} href="/account/collections">
          Collections
        </Link>
        <Link className={styles.textAction} href="/account/taste">
          Taste profile
        </Link>
        <Link className={styles.textAction} href="/contribute">
          Contribution access
        </Link>
        <SignOutButton />
      </div>
    </AuthShell>
  );
}
