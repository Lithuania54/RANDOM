import Link from "next/link";
import type { ReactNode } from "react";

import styles from "./auth.module.css";

interface AuthShellProps {
  children: ReactNode;
  eyebrow: string;
  footer?: ReactNode;
  introduction: string;
  title: string;
}

export function AuthShell({
  children,
  eyebrow,
  footer,
  introduction,
  title,
}: AuthShellProps) {
  return (
    <main className={styles.shell}>
      <Link
        className={styles.identity}
        href="/explore"
        aria-label="Return to Vilnius Explore"
      >
        <span aria-hidden="true" className={styles.identityMark} />
        <span>
          <strong>Near / Elsewhere</strong>
          <small>Vilnius field guide</small>
        </span>
      </Link>
      <section className={styles.introduction} aria-labelledby="auth-title">
        <p>{eyebrow}</p>
        <h1 id="auth-title">{title}</h1>
        <p>{introduction}</p>
        <div className={styles.routeMark} aria-hidden="true">
          <i />
          <i />
          <i />
        </div>
      </section>
      <section className={styles.panel} aria-label={`${eyebrow} form`}>
        {children}
        {footer ? <footer className={styles.footer}>{footer}</footer> : null}
      </section>
    </main>
  );
}
