import Link from "next/link";
export default function DiscoveryNotFound() {
  return (
    <main style={{ padding: "10vw" }}>
      <h1>This place is unavailable.</h1>
      <p>It may have been removed or its link may be incorrect.</p>
      <Link href="/explore">Return to Explore</Link>
    </main>
  );
}
