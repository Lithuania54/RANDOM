import { existsSync } from "node:fs";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";

import { chromium } from "@playwright/test";

const baseUrl = process.env.STAGE4_BASE_URL ?? "http://localhost:3000/explore";
const chromePath =
  process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ??
  "C:/Program Files/Google/Chrome/Application/chrome.exe";
const evidenceDirectory = join("artifacts", "stage-4", "mobile-interaction");

if (!existsSync(chromePath)) {
  throw new Error(
    "Stage 4 capture requires local Chrome. Set PLAYWRIGHT_CHROMIUM_EXECUTABLE if it is installed elsewhere.",
  );
}

await mkdir(evidenceDirectory, { recursive: true });

const browser = await chromium.launch({
  headless: true,
  executablePath: chromePath,
  args: ["--use-angle=swiftshader"],
});
const pageErrors = [];
const page = await browser.newPage({
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
  deviceScaleFactor: 1,
});

page.on("pageerror", (error) => pageErrors.push(error.message));

async function openExplore(viewport = { width: 390, height: 844 }) {
  await page.setViewportSize(viewport);
  await page.goto(baseUrl);
  await page.locator('[data-map-status="ready"]').waitFor({ timeout: 30_000 });
  await page.locator("canvas").waitFor({ timeout: 10_000 });
  await page.waitForTimeout(700);
}

async function capture(filename) {
  await page.screenshot({ path: join(evidenceDirectory, filename) });
}

async function dragHandle(distance) {
  const handle = page.locator(".discovery-detail__sheet-handle");
  const box = await handle.boundingBox();
  if (!box) throw new Error("The mobile sheet handle has no visible bounds.");
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y + distance, { steps: 5 });
  await page.mouse.up();
  await page.waitForTimeout(300);
}

await openExplore();
await capture("01-mobile-browse-390x844.png");

await page.getByRole("button", { name: "Next ranked discovery" }).click();
await page.waitForTimeout(600);
await capture("02-mobile-rail-changed-390x844.png");

await page.locator('.mobile-discovery-rail__card[data-active="true"] button').click();
await dragHandle(88);
await capture("03-mobile-selected-peek-390x844.png");

await page
  .getByRole("button", { name: "Expand selected discovery to partial details" })
  .click();
await page.waitForTimeout(300);
await capture("04-mobile-selected-partial-390x844.png");

await page
  .getByRole("button", { name: "Expand selected discovery to full details" })
  .click();
await page.waitForTimeout(300);
await capture("05-mobile-selected-full-390x844.png");

await page.getByRole("button", { name: "Close selected discovery" }).click();
await page.getByRole("button", { name: "Close selected discovery" }).click();
await page.getByRole("button", { name: "Next ranked discovery" }).click();
await page.waitForTimeout(650);
await capture("06-mobile-next-recommendation-390x844.png");

await openExplore();
await page.getByRole("button", { name: /Make me a journey/ }).click();
await page.waitForTimeout(650);
await capture("07-mobile-journey-overview-390x844.png");

await page.getByRole("button", { name: "Open next stop" }).click();
await page.waitForTimeout(500);
await capture("08-mobile-journey-selected-390x844.png");

await page.getByRole("button", { name: "Mark found" }).click();
await page.waitForTimeout(250);
await capture("09-mobile-journey-found-390x844.png");

await openExplore({ width: 320, height: 844 });
await capture("10-mobile-browse-320x844.png");

await openExplore({ width: 844, height: 390 });
await capture("11-mobile-landscape-browse-844x390.png");

await browser.close();

if (pageErrors.length) {
  throw new Error(`Browser page errors: ${pageErrors.join(" | ")}`);
}

console.log(`Captured 11 Stage 4 mobile states in ${evidenceDirectory}.`);
