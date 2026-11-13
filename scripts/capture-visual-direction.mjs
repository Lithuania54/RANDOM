import { chromium } from "@playwright/test";
import { mkdir } from "node:fs/promises";

const root = "artifacts/design-redesign-visual-direction";
const browser = await chromium.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: true,
  args: ["--use-angle=swiftshader"],
});
const references = process.argv.includes("--references");
const sites = references
  ? [
      ["union", "https://db-union-awards.webflow.io/"],
      ["huyml", "https://huyml.co/"],
      ["mecha", "https://mecha-xyz.webflow.io/"],
      ["area", "https://www.area.tech/"],
    ]
  : [
      ["home", "/"],
      ["places", "/vilnius"],
      ["explore", "/explore"],
      ["contribution", "/contribute"],
      ["collection", "/collection/four-versions-of-vilnius-collection"],
    ];
const sizes = references
  ? [
      [1440, 900],
      [390, 844],
    ]
  : [
      [1440, 900],
      [390, 844],
      [320, 700],
    ];
await mkdir(`${root}/${references ? "references" : "screenshots"}`, { recursive: true });
for (const [width, height] of sizes) {
  const page = await browser.newPage({
    viewport: { width, height },
    isMobile: width < 500,
    hasTouch: width < 500,
  });
  for (const [name, url] of sites) {
    if (process.env.CAPTURE_PAGE && name !== process.env.CAPTURE_PAGE) continue;
    await page.goto(
      references ? url : `http://localhost:3000/design-review/v2${url === "/" ? "" : url}`,
      { waitUntil: "domcontentloaded", timeout: 45000 },
    );
    await page.waitForTimeout(references ? 7000 : 1200);
    if (name === "explore") {
      await page
        .locator('.mapbox-spatial-surface[data-map-status="ready"]')
        .waitFor({ timeout: 30000 });
      await page.locator('[class*="__citySearching"]').waitFor({ state: "hidden" });
      await page.waitForTimeout(1000);
    }
    await page.screenshot({
      path: `${root}/${references ? "references" : "screenshots"}/${name}-${width}.png`,
    });
    console.log(`${name} ${width}: ${await page.title()}`);
    if (references) {
      await page.mouse.wheel(0, 700);
      await page.waitForTimeout(1700);
      await page.screenshot({ path: `${root}/references/${name}-${width}-scroll.png` });
    }
  }
  await page.close();
}
await browser.close();
