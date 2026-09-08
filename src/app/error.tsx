"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function AppError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useEffect(() => {
    console.error("[ui] Route render failed", error.digest ?? "no-digest");
  }, [error.digest]);

  return (
    <main className="route-status-shell">
      <p className="route-status-shell__eyebrow">Temporary interruption</p>
      <h1>This part of Vilnius is unavailable right now.</h1>
      <p>Your account and changes have not been assumed successful. Retry safely.</p>
      <div className="route-status-shell__actions">
        <button type="button" onClick={() => retry()}>
          Try again
        </button>
        <Link href="/explore">Return to Explore</Link>
      </div>
    </main>
  );
}
