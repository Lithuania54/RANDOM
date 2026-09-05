"use client";
import Link from "next/link";
export default function DiscoveryError({ reset }: { reset: () => void }) {
  return (
    <main style={{ padding: "10vw" }}>
      <h1>We couldn’t load this place.</h1>
      <p>Details are temporarily unavailable. Your saved places have not been changed.</p>
      <button type="button" onClick={reset}>
        Try again
      </button>
      <p>
        <Link href="/explore">Return to Explore</Link>
      </p>
    </main>
  );
}
