import { chromium } from "@playwright/test";

const chromePath =
  process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ??
  "C:/Program Files/Google/Chrome/Application/chrome.exe";

const browser = await chromium.launch({
  executablePath: chromePath,
  headless: true,
  args: ["--use-angle=swiftshader"],
});

const results = [];
for (const viewport of [
  { name: "1440x900", width: 1440, height: 900, mobile: false },
  { name: "390x844", width: 390, height: 844, mobile: true },
]) {
  const page = await browser.newPage({
    viewport: { width: viewport.width, height: viewport.height },
    isMobile: viewport.mobile,
    hasTouch: viewport.mobile,
  });
  await page.goto("http://localhost:3000/design-review/v2/explore");
  const map = page.locator(".mapbox-spatial-surface");
  await map.waitFor();
  await page.waitForFunction(
    () =>
      document.querySelector(".mapbox-spatial-surface")?.getAttribute("data-map-status") ===
      "ready",
  );
  await page.locator(".beacon").first().click();
  await page.getByRole("button", { name: "Close selected place" }).waitFor();

  results.push(
    await page.evaluate((name) => {
      const mapElement = document.querySelector(".mapbox-spatial-surface");
      const resources = performance.getEntriesByType("resource");
      const navigation = performance.getEntriesByType("navigation")[0];
      const nextImages = resources.filter((entry) => entry.name.includes("/_next/image"));
      const mapbox = resources.filter((entry) => entry.name.includes("mapbox.com"));
      const transfer = (entries) =>
        Math.round(entries.reduce((total, entry) => total + entry.transferSize, 0) / 1024);
      return {
        viewport: name,
        navigationDomContentLoadedMs: Math.round(navigation.domContentLoadedEventEnd),
        navigationLoadMs: Math.round(navigation.loadEventEnd),
        mapReadyMs: Number(mapElement?.dataset.mapReadyMs ?? -1),
        mapInitializations: Number(mapElement?.dataset.mapInitializations ?? -1),
        candidateCount: Number(mapElement?.dataset.mapBeacons ?? -1),
        visibleDomMarkers: document.querySelectorAll(".mapbox-beacon-host").length,
        longTasks: Number(mapElement?.dataset.mapLongTasks ?? -1),
        domNodes: document.querySelectorAll("*").length,
        resourceRequests: resources.length,
        observedTransferKb: transfer(resources),
        mapboxRequests: mapbox.length,
        observedMapboxTransferKb: transfer(mapbox),
        optimizedImageRequests: nextImages.length,
        observedOptimizedImageTransferKb: transfer(nextImages),
      };
    }, viewport.name),
  );
  await page.close();
}

await browser.close();
process.stdout.write(`${JSON.stringify(results, null, 2)}\n`);
