import Link from "next/link";

export default function NotFound() {
  return (
    <main className="route-status-shell">
      <p className="route-status-shell__eyebrow">Not found</p>
      <h1>That Vilnius page is not available.</h1>
      <p>It may be private, unpublished, removed, or the address may be incorrect.</p>
      <Link href="/explore">Return to Explore</Link>
    </main>
  );
}
