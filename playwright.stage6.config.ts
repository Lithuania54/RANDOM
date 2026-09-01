import { existsSync } from "node:fs";

import { defineConfig } from "@playwright/test";

const localChromePath =
  process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ??
  "C:/Program Files/Google/Chrome/Application/chrome.exe";

if (!existsSync(localChromePath)) {
  throw new Error(
    "Stage 6 E2E requires local Chrome. Set PLAYWRIGHT_CHROMIUM_EXECUTABLE if it is installed elsewhere.",
  );
}

export default defineConfig({
  testDir: "./tests/e2e/stage6",
  outputDir: "artifacts/stage-6/test-results",
  fullyParallel: false,
  workers: 1,
  timeout: 60_000,
  expect: {
    timeout: 12_000,
  },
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
    trace: "off",
    video: "off",
  },
  webServer: {
    command: "pnpm dev",
    url: "http://localhost:3000/explore",
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
