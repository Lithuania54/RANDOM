"use client";

export default function GlobalError({ retry }: { retry: () => void }) {
  return (
    <html lang="en">
      <body
        style={{
          background: "#f3efe5",
          color: "#1d261d",
          fontFamily: "system-ui, sans-serif",
          margin: 0,
        }}
      >
        <main style={{ margin: "10vh auto", maxWidth: 620, padding: 24 }}>
          <title>Temporary interruption — Near / Elsewhere</title>
          <h1>Near / Elsewhere could not load.</h1>
          <p>No change has been assumed successful. You can retry this request safely.</p>
          <button
            type="button"
            onClick={() => retry()}
            style={{ minHeight: 44, padding: "10px 18px" }}
          >
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
