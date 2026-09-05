import { defineConfig } from "@playwright/test";
import stage9 from "./playwright.stage9.config";

export default defineConfig({
  ...stage9,
  testMatch: "production.spec.ts",
  outputDir: "artifacts/stage-9/production-test-results",
  webServer: {
    command: "pnpm start",
    url: "http://localhost:3000/explore",
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
