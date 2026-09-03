import { existsSync } from "node:fs";

import { defineConfig } from "@playwright/test";

const localChromePath =
  process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ??
  "C:/Program Files/Google/Chrome/Application/chrome.exe";

if (!existsSync(localChromePath)) {
  throw new Error(
    "Stage 8 E2E requires local Chrome. Set PLAYWRIGHT_CHROMIUM_EXECUTABLE if needed.",
  );
}

export default defineConfig({
  testDir: "./tests/e2e/stage8",
  outputDir: "artifacts/stage-8/test-results",
  fullyParallel: false,
  workers: 1,
  timeout: 120_000,
  expect: { timeout: 15_000 },
  use: {
    baseURL: "http://localhost:3000",
    browserName: "chromium",
    headless: true,
    viewport: { width: 1365, height: 900 },
    launchOptions: {
      executablePath: localChromePath,
      args: ["--use-angle=swiftshader"],
    },
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
    video: "off",
  },
  webServer: {
    command: "pnpm dev",
    url: "http://localhost:3000/explore",
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
