import Link from "next/link";

export default function EventNotFound() {
  return (
    <main style={{ padding: "10vw" }}>
      <h1>This event is unavailable.</h1>
      <p>It may no longer be published or this link may be incorrect.</p>
      <Link href="/explore">Return to Explore</Link>
    </main>
  );
}
