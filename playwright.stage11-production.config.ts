import { defineConfig } from "@playwright/test";

import stage11 from "./playwright.stage11.config";

export default defineConfig({
  ...stage11,
  testMatch: "production.spec.ts",
  outputDir: "artifacts/stage-11/production-test-results",
  webServer: {
    command: "pnpm start",
    url: "http://localhost:3000/explore",
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
