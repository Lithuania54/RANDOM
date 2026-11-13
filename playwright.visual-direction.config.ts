import { defineConfig } from "@playwright/test";
import previous from "./playwright.design-redesign-phase2t.config";

export default defineConfig({
  ...previous,
  testMatch: "visual-direction.spec.ts",
  outputDir: "artifacts/design-redesign-visual-direction/test-results",
  timeout: 180_000,
});
