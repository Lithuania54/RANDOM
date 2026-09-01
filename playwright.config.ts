import { existsSync } from "node:fs";

import { defineConfig } from "@playwright/test";

const localChromePath =
  process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ??
  "C:/Program Files/Google/Chrome/Application/chrome.exe";

if (!existsSync(localChromePath)) {
  throw new Error(
    "Stage 4 E2E requires local Chrome. Set PLAYWRIGHT_CHROMIUM_EXECUTABLE if it is installed elsewhere.",
  );
}

export default defineConfig({
  testDir: "./tests/e2e",
  testMatch: "explore-mobile.spec.ts",
  outputDir: "artifacts/stage-4/test-results",
  fullyParallel: false,
  timeout: 30_000,
  expect: {
    timeout: 10_000,
  },
  use: {
    baseURL: "http://localhost:3000",
    browserName: "chromium",
    headless: true,
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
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
    url: "http://localhost:3000/explore",
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
