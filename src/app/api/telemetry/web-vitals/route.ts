import { NextResponse, type NextRequest } from "next/server";

const names = new Set(["LCP", "INP", "CLS", "FCP", "TTFB"]);
const ratings = new Set(["good", "needs-improvement", "poor"]);
const metricKeys = new Set(["name", "navigationType", "rating", "value"]);

export async function POST(request: NextRequest) {
  if (process.env.NEXT_PUBLIC_ENABLE_TECHNICAL_TELEMETRY !== "true") {
    return new NextResponse(null, { status: 404 });
  }
  const length = Number(request.headers.get("content-length") ?? 0);
  if (length > 1_024) return new NextResponse(null, { status: 413 });
  try {
    const body = await request.text();
    if (new TextEncoder().encode(body).byteLength > 1_024)
      return new NextResponse(null, { status: 413 });
    const metric = JSON.parse(body) as Record<string, unknown>;
    if (
      !metric ||
      typeof metric !== "object" ||
      Array.isArray(metric) ||
      Object.keys(metric).length !== metricKeys.size ||
      !Object.keys(metric).every((key) => metricKeys.has(key)) ||
      !names.has(String(metric.name)) ||
      !ratings.has(String(metric.rating)) ||
      typeof metric.value !== "number" ||
      !Number.isFinite(metric.value) ||
      metric.value < 0 ||
      metric.value > 3_600_000 ||
      typeof metric.navigationType !== "string" ||
      metric.navigationType.length > 40
    ) {
      return new NextResponse(null, { status: 400 });
    }
    console.info("[web-vital]", {
      name: metric.name,
      value: metric.value,
      rating: metric.rating,
      navigationType: metric.navigationType,
    });
    return new NextResponse(null, { status: 204 });
  } catch {
    return new NextResponse(null, { status: 400 });
  }
}
