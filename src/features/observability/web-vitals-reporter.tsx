"use client";

import { useReportWebVitals } from "next/web-vitals";

const enabled = process.env.NEXT_PUBLIC_ENABLE_TECHNICAL_TELEMETRY === "true";

export function WebVitalsReporter() {
  useReportWebVitals((metric) => {
    if (!enabled) return;
    const body = JSON.stringify({
      name: metric.name,
      value: Number(metric.value.toFixed(3)),
      rating: metric.rating,
      navigationType: metric.navigationType,
    });
    if (body.length > 1_024) return;
    navigator.sendBeacon("/api/telemetry/web-vitals", body);
  });
  return null;
}
