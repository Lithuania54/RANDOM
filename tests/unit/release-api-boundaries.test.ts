import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import { POST as recordRecommendationEvent } from "@/app/api/recommendation-events/route";
import { POST as recordWebVital } from "@/app/api/telemetry/web-vitals/route";

vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: vi.fn(),
}));

afterEach(() => vi.unstubAllEnvs());

describe("release API input boundaries", () => {
  it("rejects a chunked oversized recommendation body without trusting Content-Length", async () => {
    const response = await recordRecommendationEvent(
      new Request("http://localhost/api/recommendation-events", {
        method: "POST",
        body: JSON.stringify({ padding: "x".repeat(5_000) }),
        headers: { "content-type": "application/json" },
      }),
    );

    expect(response.status).toBe(413);
  });

  it("rejects unknown recommendation-event fields", async () => {
    const response = await recordRecommendationEvent(
      new Request("http://localhost/api/recommendation-events", {
        method: "POST",
        body: JSON.stringify({ unexpected: true }),
        headers: { "content-type": "application/json" },
      }),
    );

    expect(response.status).toBe(400);
  });

  it("rejects oversized and expanded technical telemetry payloads", async () => {
    vi.stubEnv("NEXT_PUBLIC_ENABLE_TECHNICAL_TELEMETRY", "true");
    const oversized = await recordWebVital(
      new NextRequest("http://localhost/api/telemetry/web-vitals", {
        method: "POST",
        body: JSON.stringify({ padding: "x".repeat(1_100) }),
        headers: { "content-type": "application/json" },
      }),
    );
    const expanded = await recordWebVital(
      new NextRequest("http://localhost/api/telemetry/web-vitals", {
        method: "POST",
        body: JSON.stringify({
          name: "LCP",
          navigationType: "navigate",
          rating: "good",
          value: 1,
          privateContext: "must-not-be-accepted",
        }),
        headers: { "content-type": "application/json" },
      }),
    );

    expect(oversized.status).toBe(413);
    expect(expanded.status).toBe(400);
  });
});
