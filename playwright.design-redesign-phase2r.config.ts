import { existsSync } from "node:fs";

import { defineConfig, devices } from "@playwright/test";

const localChromePath =
  process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ??
  "C:/Program Files/Google/Chrome/Application/chrome.exe";

if (!existsSync(localChromePath)) {
  throw new Error(
    "Phase 2R browser checks require local Chrome. Set PLAYWRIGHT_CHROMIUM_EXECUTABLE if it is installed elsewhere.",
  );
}

export default defineConfig({
  testDir: "./tests/e2e",
  testMatch: "design-redesign-phase2r.spec.ts",
  outputDir: "artifacts/design-redesign-phase-2r/test-results",
  fullyParallel: false,
  timeout: 45_000,
  expect: { timeout: 15_000 },
  projects: [
    {
      name: "desktop-1440",
      use: { viewport: { width: 1440, height: 1000 } },
    },
    {
      name: "mobile-390",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
      },
    },
    {
      name: "mobile-320",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 320, height: 720 },
        isMobile: true,
        hasTouch: true,
      },
    },
  ],
  use: {
    baseURL: "http://localhost:3000",
    browserName: "chromium",
    headless: true,
    deviceScaleFactor: 1,
    launchOptions: {
      executablePath: localChromePath,
      args: ["--use-angle=swiftshader"],
    },
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
  },
  webServer: {
    command: "pnpm dev",
    url: "http://localhost:3000/design-review/v2",
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
