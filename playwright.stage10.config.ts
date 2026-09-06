import { defineConfig } from "@playwright/test";

import stage8 from "./playwright.stage8.config";

export default defineConfig({
  ...stage8,
  maxFailures: 1,
  timeout: 300_000,
  use: { ...stage8.use, actionTimeout: 15_000 },
  testDir: "./tests/e2e/stage10",
  testMatch: "community.spec.ts",
  outputDir: "artifacts/stage-10/test-results",
});
