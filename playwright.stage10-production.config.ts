import { defineConfig } from "@playwright/test";

import stage10 from "./playwright.stage10.config";

export default defineConfig({
  ...stage10,
  testMatch: "production.spec.ts",
  outputDir: "artifacts/stage-10/production-test-results",
  webServer: {
    command: "pnpm start",
    url: "http://localhost:3000/explore",
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
