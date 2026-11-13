import { existsSync } from "node:fs";

import { defineConfig, devices } from "@playwright/test";

const localChromePath =
  process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ??
  "C:/Program Files/Google/Chrome/Application/chrome.exe";

if (!existsSync(localChromePath)) {
  throw new Error(
    "Phase 2S browser checks require local Chrome. Set PLAYWRIGHT_CHROMIUM_EXECUTABLE if it is installed elsewhere.",
  );
}

const desktop = (width: number, height: number) => ({
  name: `desktop-${width}`,
  use: { viewport: { width, height } },
});

export default defineConfig({
  testDir: "./tests/e2e",
  testMatch: "design-redesign-phase2s.spec.ts",
  outputDir: "artifacts/design-redesign-phase-2s/test-results",
  fullyParallel: false,
  workers: 1,
  timeout: 60_000,
  expect: { timeout: 20_000 },
  projects: [
    desktop(1440, 1000),
    desktop(1280, 900),
    desktop(1024, 768),
    desktop(768, 900),
    {
      name: "mobile-390",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
      },
    },
    {
      name: "mobile-320",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 320, height: 720 },
        isMobile: true,
        hasTouch: true,
      },
    },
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
