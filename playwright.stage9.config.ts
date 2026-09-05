import { defineConfig } from "@playwright/test";
import stage8 from "./playwright.stage8.config";
export default defineConfig({
  ...stage8,
  maxFailures: 1,
  use: { ...stage8.use, actionTimeout: 15_000 },
  testDir: "./tests/e2e/stage9",
  testMatch: "saved-places.spec.ts",
  outputDir: "artifacts/stage-9/test-results",
});
