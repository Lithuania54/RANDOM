import { mkdir } from "node:fs/promises";
import path from "node:path";

import { chromium } from "@playwright/test";

const output = path.resolve("artifacts/design-redesign-phase-2s/references");
await mkdir(output, { recursive: true });

const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: ["--use-angle=swiftshader"],
});

async function captureReference({ name, url, viewport, afterLoad }) {
  const page = await browser.newPage({ viewport });
  await page.goto(url, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await page.waitForTimeout(2_500);
  await afterLoad?.(page);
  await page.screenshot({
    caret: "initial",
    path: path.join(output, `${name}.png`),
  });
  console.log(
    JSON.stringify({
      name,
      title: await page.title(),
      url: page.url(),
      links: await page.getByRole("link").count(),
      viewport,
    }),
  );
  await page.close();
}

await captureReference({
  name: "jesper-index-1440",
  url: "https://jesperlandberg.com/full/",
  viewport: { width: 1440, height: 900 },
});

await captureReference({
  name: "jesper-index-active-1440",
  url: "https://jesperlandberg.com/full/",
  viewport: { width: 1440, height: 900 },
  afterLoad: async (page) => {
    await page.getByRole("link", { name: "Nathan Riley", exact: true }).hover();
    await page.waitForTimeout(500);
  },
});

await captureReference({
  name: "jesper-featured-later-1440",
  url: "https://jesperlandberg.com/",
  viewport: { width: 1440, height: 900 },
  afterLoad: async (page) => {
    await page.mouse.wheel(0, 1_500);
    await page.waitForTimeout(900);
  },
});

await captureReference({
  name: "jesper-index-390",
  url: "https://jesperlandberg.com/full/",
  viewport: { width: 390, height: 844 },
});

await captureReference({
  name: "huy-line-1440",
  url: "https://huyml.co/",
  viewport: { width: 1440, height: 900 },
});

await captureReference({
  name: "huy-line-later-1440",
  url: "https://huyml.co/",
  viewport: { width: 1440, height: 900 },
  afterLoad: async (page) => {
    await page.mouse.wheel(0, 1_100);
    await page.waitForTimeout(900);
  },
});

await captureReference({
  name: "huy-line-390",
  url: "https://huyml.co/",
  viewport: { width: 390, height: 844 },
});

await browser.close();
