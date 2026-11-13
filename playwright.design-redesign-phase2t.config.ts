import { existsSync } from "node:fs";

import { defineConfig, devices } from "@playwright/test";

const localChromePath =
  process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ??
  "C:/Program Files/Google/Chrome/Application/chrome.exe";

if (!existsSync(localChromePath)) {
  throw new Error(
    "Phase 2T browser checks require local Chrome. Set PLAYWRIGHT_CHROMIUM_EXECUTABLE if it is installed elsewhere.",
  );
}

const viewport = (name: string, width: number, height: number, mobile = false) => ({
  name,
  use: {
    ...(mobile ? devices["Desktop Chrome"] : {}),
    viewport: { width, height },
    ...(mobile ? { isMobile: true, hasTouch: true } : {}),
  },
});

export default defineConfig({
  testDir: "./tests/e2e",
  testMatch: "design-redesign-phase2t.spec.ts",
  outputDir: "artifacts/design-redesign-phase-2t/test-results",
  fullyParallel: false,
  workers: 1,
  timeout: 90_000,
  expect: { timeout: 25_000 },
  projects: [
    viewport("desktop-1440x900", 1440, 900),
    viewport("desktop-1280x800", 1280, 800),
    viewport("tablet-1024x768", 1024, 768),
    viewport("tablet-768x1024", 768, 1024),
    viewport("mobile-430x932", 430, 932, true),
    viewport("mobile-390x844", 390, 844, true),
    viewport("mobile-375x812", 375, 812, true),
    viewport("mobile-320x700", 320, 700, true),
  ],
  use: {
    baseURL: "http://localhost:3000",
    browserName: "chromium",
    headless: true,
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
    url: "http://localhost:3000/design-review/v2",
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
