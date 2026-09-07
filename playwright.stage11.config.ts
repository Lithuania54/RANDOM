import { defineConfig } from "@playwright/test";

import stage10 from "./playwright.stage10.config";

export default defineConfig({
  ...stage10,
  maxFailures: 1,
  timeout: 300_000,
  use: { ...stage10.use, actionTimeout: 20_000 },
  testDir: "./tests/e2e/stage11",
  testMatch: "stories.spec.ts",
  outputDir: "artifacts/stage-11/test-results",
  webServer: {
    command: "pnpm dev",
    url: "http://localhost:3000/explore",
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
