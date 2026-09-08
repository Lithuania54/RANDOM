import { existsSync } from "node:fs";
import path from "node:path";

import { defineConfig } from "@playwright/test";

const localChromePath =
  process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ??
  "C:/Program Files/Google/Chrome/Application/chrome.exe";
process.env.STAGE12_EVIDENCE_ROOT ??= path.resolve(
  "artifacts/stage-12/journey-regressions",
);

export default defineConfig({
  testDir: "./tests/e2e",
  testMatch: [
    "stage6/authentication.spec.ts",
    "stage7/onboarding.spec.ts",
    "stage9/saved-places.spec.ts",
    "stage10/community.spec.ts",
    "stage11/stories.spec.ts",
    "stage12/release.spec.ts",
  ],
  grep: /release routes|anonymous discovery, focus|Mapbox outage|representative text|desktop production lab|constrained mobile lab|signup confirmation creates|a new authenticated user completes calibration|persistent save, account list|Flows A–G — proposals|collection management persists order|authored route, one-map Journey/,
  outputDir: "artifacts/stage-12/test-results",
  fullyParallel: false,
  workers: 1,
  timeout: 120_000,
  expect: { timeout: 30_000 },
  use: {
    baseURL: "http://localhost:3000",
    browserName: "chromium",
    headless: true,
    viewport: { width: 1440, height: 900 },
    launchOptions: {
      executablePath: existsSync(localChromePath) ? localChromePath : undefined,
      args: ["--use-angle=swiftshader"],
    },
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
  },
  webServer: {
    command: "pnpm start",
    url: "http://localhost:3000/api/health/live",
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
