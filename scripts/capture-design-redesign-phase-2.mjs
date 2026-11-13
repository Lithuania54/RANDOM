import { writeFile } from "node:fs/promises";
import path from "node:path";

import { chromium } from "@playwright/test";

const baseURL = "http://localhost:3000";
const outputDirectory = path.resolve("artifacts/design-redesign-phase-2");
const browser = await chromium.launch({
  executablePath:
    process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ??
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: true,
  args: ["--use-angle=swiftshader"],
});

const report = {
  consoleErrors: [],
  ignoredExistingConsole: [],
  pageErrors: [],
  requestFailures: [],
  checks: {},
  metrics: {},
};

const context = await browser.newContext({
  viewport: { width: 1440, height: 1000 },
  deviceScaleFactor: 1,
});
const page = await context.newPage();

page.on("console", (message) => {
  if (message.type() !== "error") return;
  if (message.location().url.endsWith("/favicon.ico")) {
    report.ignoredExistingConsole.push("Missing repository favicon.ico");
    return;
  }
  report.consoleErrors.push(message.text());
});
page.on("pageerror", (error) => report.pageErrors.push(error.message));
page.on("requestfailed", (request) => {
  const url = request.url();
  const failure = request.failure()?.errorText ?? "failed";
  if (url.includes("events.mapbox.com")) return;
  if (url.includes("api.mapbox.com") && failure === "net::ERR_ABORTED") return;
  report.requestFailures.push(`${failure} ${url}`);
});

await page.addInitScript(() => {
  window.__phase2Vitals = { cls: 0, inp: 0, lcp: 0 };
  new PerformanceObserver((list) => {
    const entries = list.getEntries();
    const last = entries.at(-1);
    if (last) window.__phase2Vitals.lcp = Math.round(last.startTime);
  }).observe({ type: "largest-contentful-paint", buffered: true });
  new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) {
      if (!entry.hadRecentInput) window.__phase2Vitals.cls += entry.value;
    }
  }).observe({ type: "layout-shift", buffered: true });
  new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) {
      if (entry.interactionId && entry.duration > window.__phase2Vitals.inp) {
        window.__phase2Vitals.inp = Math.round(entry.duration);
      }
    }
  }).observe({ type: "event", buffered: true, durationThreshold: 16 });
});

async function visit(route, settle = 450) {
  await page.goto(`${baseURL}${route}`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(settle);
}

async function shot(name, options = {}) {
  await page.screenshot({
    caret: "initial",
    path: path.join(outputDirectory, `${name}.png`),
    fullPage: options.fullPage ?? false,
  });
}

async function openIndex() {
  await page
    .locator("button:visible")
    .filter({ hasText: /^INDEX$/ })
    .click();
  await page.locator("dialog[open]").waitFor();
}

async function openCollection() {
  await page.getByRole("button", { name: "OPEN SLEEVE" }).click();
  await page.waitForTimeout(550);
}

async function waitForMap() {
  try {
    await page.locator('[data-map-status="ready"]').waitFor({ timeout: 15_000 });
  } catch {
    await page.locator(".mapbox-fallback").waitFor({ timeout: 5_000 });
  }
}

async function horizontalOverflow() {
  return page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
}

await visit("/design-review/v2", 700);
await shot("01-home-1440");
report.metrics.home = await page.evaluate(() => {
  const resources = performance.getEntriesByType("resource");
  const fonts = resources.filter(
    (entry) => entry.name.includes(".woff2") || entry.name.includes(".ttf"),
  );
  const scripts = resources.filter((entry) => entry.initiatorType === "script");
  const images = resources.filter(
    (entry) => entry.initiatorType === "img" || entry.name.includes("/_next/image?"),
  );
  return {
    cls: window.__phase2Vitals?.cls ?? null,
    fontTransferBytes: fonts.reduce((sum, entry) => sum + (entry.transferSize || 0), 0),
    fontUrls: fonts.map((entry) => entry.name.split("/").at(-1)),
    imageRequests: images.length,
    imageTransferBytes: images.reduce((sum, entry) => sum + (entry.transferSize || 0), 0),
    jsTransferBytes: scripts.reduce((sum, entry) => sum + (entry.transferSize || 0), 0),
    lcpMs: window.__phase2Vitals?.lcp ?? null,
  };
});
await openIndex();
await shot("02-home-index-open-1440");
const indexSearch = page.getByRole("searchbox", {
  name: "Find a place, area, or way in",
});
await indexSearch.fill("Lukiškės");
report.checks.indexSearchFindsVerifiedRecord =
  (await page.getByRole("link", { name: /Lukiškės Prison 2\.0/i }).count()) === 1;
await page.keyboard.press("Escape");
await page.waitForFunction(() => document.activeElement?.textContent?.trim() === "INDEX");
report.checks.indexFocusRestoredDesktop = await page.evaluate(
  () => document.activeElement?.textContent?.trim() === "INDEX",
);

await visit("/design-review/v2/explore", 300);
await waitForMap();
await shot("03-explore-1440");
const mapInitializationsBefore = await page
  .locator("[data-map-initializations]")
  .getAttribute("data-map-initializations");
await openIndex();
await shot("04-explore-index-open-1440");
await page.keyboard.press("Escape");
await page.locator('section[aria-label$="prototype results"] ol button').first().click();
await page.locator("aside[aria-labelledby=selected-record-title]").waitFor();
await page.waitForTimeout(300);
await shot("05-explore-selected-1440");
const mapInitializationsAfter = await page
  .locator("[data-map-initializations]")
  .getAttribute("data-map-initializations");
report.checks.oneMapInitialization =
  mapInitializationsBefore === "1" && mapInitializationsAfter === "1";
report.metrics.explore = await page.evaluate(() => {
  const resources = performance.getEntriesByType("resource");
  const scripts = resources.filter((entry) => entry.initiatorType === "script");
  const images = resources.filter((entry) => entry.initiatorType === "img");
  const map = document.querySelector("[data-map-ready-ms]");
  return {
    cls: window.__phase2Vitals?.cls ?? null,
    imageRequests: images.length,
    inpMs: window.__phase2Vitals?.inp ?? null,
    jsTransferBytes: scripts.reduce((sum, entry) => sum + (entry.transferSize || 0), 0),
    lcpMs: window.__phase2Vitals?.lcp ?? null,
    mapInitializations: map?.getAttribute("data-map-initializations"),
    mapReadyMs: map?.getAttribute("data-map-ready-ms"),
  };
});
await page.goBack();
await page.waitForFunction(
  () => !new URL(window.location.href).searchParams.has("selected"),
);
report.checks.exploreBackRestoresUnselectedMap =
  (await page.locator("aside[aria-labelledby=selected-record-title]").count()) === 0 &&
  (await page
    .locator("[data-map-initializations]")
    .getAttribute("data-map-initializations")) === "1";

await visit("/design-review/v2/vilnius");
await shot("06-places-index-1440");
await visit("/design-review/v2/place/mo-museum", 700);
await shot("07-place-detail-1440");
await visit("/design-review/v2/place/sodas-2123");
await shot("08-field-record-1440");
await visit("/design-review/v2/collection/four-versions-of-vilnius-collection");
await openCollection();
await shot("09-collection-1440", { fullPage: true });
await visit("/design-review/v2/contribute");
await shot("10-contribute-1440");
await page.getByRole("button", { name: "CONTINUE" }).click();
report.checks.contributionUsesNativeValidation = await page
  .locator('input[name="name"]')
  .evaluate((input) => !input.validity.valid && input.validationMessage.length > 0);

await page.setViewportSize({ width: 390, height: 844 });
await visit("/design-review/v2", 500);
await shot("11-home-390");
await visit("/design-review/v2/explore", 250);
await waitForMap();
await shot("12-explore-390");
await openIndex();
await shot("13-index-390");
await page.getByText("Beyond the Postcard").scrollIntoViewIfNeeded();
await shot("22-index-edition-390");
await page.keyboard.press("Escape");
await page.waitForFunction(() => document.activeElement?.textContent?.trim() === "INDEX");
report.checks.indexFocusRestoredMobile = await page.evaluate(
  () => document.activeElement?.textContent?.trim() === "INDEX",
);
await visit("/design-review/v2/vilnius");
await shot("14-places-390");
await visit("/design-review/v2/place/mo-museum", 600);
await shot("15-detail-390");
await visit("/design-review/v2/collection/four-versions-of-vilnius-collection");
await openCollection();
await shot("16-collection-390");
await visit("/design-review/v2/contribute");
await shot("17-contribute-390");

await page.setViewportSize({ width: 320, height: 720 });
await visit("/design-review/v2", 500);
await shot("18-home-320");
await visit("/design-review/v2/explore", 250);
await waitForMap();
await shot("19-explore-320");
await visit("/design-review/v2/vilnius");
await shot("20-places-320");
await visit("/design-review/v2/contribute");
await shot("21-contribute-320");

for (const width of [1440, 1024, 768, 390, 320]) {
  await page.setViewportSize({ width, height: width <= 390 ? 844 : 900 });
  for (const route of [
    "/design-review/v2",
    "/design-review/v2/explore",
    "/design-review/v2/vilnius",
    "/design-review/v2/place/mo-museum",
    "/design-review/v2/collection/four-versions-of-vilnius-collection",
    "/design-review/v2/contribute",
  ]) {
    await visit(route, 100);
    report.checks[`overflow:${width}:${route}`] = await horizontalOverflow();
  }
}

await page.setViewportSize({ width: 390, height: 844 });
await visit("/design-review/v2");
const viva = page.getByRole("link", { name: /pull the life line/i });
await viva.focus();
await page.keyboard.press("Enter");
await page.waitForURL("**/design-review/v2/explore");
report.checks.vivaKeyboardNavigation = true;

await page.emulateMedia({ reducedMotion: "reduce" });
await visit("/design-review/v2");
const transitionDuration = await page
  .getByRole("link", { name: /pull the life line/i })
  .evaluate((element) => getComputedStyle(element).transitionDuration);
report.checks.reducedMotionTransition = transitionDuration;

await writeFile(
  path.join(outputDirectory, "browser-report.json"),
  `${JSON.stringify(report, null, 2)}\n`,
  "utf8",
);

await context.close();
await browser.close();

console.log(JSON.stringify(report, null, 2));
