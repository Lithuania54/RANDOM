import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

import { expect, test } from "@playwright/test";

test("public discovery, touch, history, forms, and civil time remain usable", async ({
  page,
}, testInfo) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));

  const response = await page.goto("/explore");
  expect(response?.status()).toBe(200);
  const surface = page.locator(".mapbox-spatial-surface");
  await expect.poll(() => surface.getAttribute("data-map-status")).not.toBe("loading");
  const mapStatus = await surface.getAttribute("data-map-status");
  if (mapStatus === "ready") {
    await expect(surface).toHaveAttribute("data-map-initializations", "1");
  }

  if (mapStatus !== "ready") {
    await page.getByRole("button", { name: "Open the index" }).click();
  }
  const returnTrigger =
    mapStatus === "ready"
      ? page
          .getByRole("region", { name: "Ranked discovery rail" })
          .getByRole("button", { name: /^01/ })
      : page.locator(".discovery-list__items button").first();
  await returnTrigger.click();
  await expect(page.locator(".discovery-detail h1")).toBeVisible();
  await page.goBack();
  await expect(page.locator(".mapbox-spatial-surface")).toBeVisible();
  await expect(returnTrigger).toBeFocused();

  await page.goto("/sign-in");
  await expect(page.getByLabel("Email")).toBeVisible();
  await expect(page.getByLabel("Password")).toBeVisible();
  const signIn = await page.getByRole("button", { name: "Sign in" }).boundingBox();
  expect(signIn?.height).toBeGreaterThanOrEqual(44);
  await page.waitForLoadState("networkidle");

  await page.goto("/events/swedbank-vilnius-marathon-2026");
  await expect(page.getByText("Europe/Vilnius")).toBeVisible();
  await expect(page.getByRole("link", { name: /Event source/ })).toHaveAttribute(
    "href",
    /^https:\/\//,
  );
  const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(scrollWidth).toBeLessThanOrEqual(390);
  expect(errors).toEqual([]);

  const evidenceRoot = path.resolve("artifacts/stage-12");
  mkdirSync(evidenceRoot, { recursive: true });
  writeFileSync(
    path.join(evidenceRoot, `browser-${testInfo.project.name}.json`),
    `${JSON.stringify(
      {
        browser: testInfo.project.name,
        mapStatus,
        viewport: "390x844 with touch enabled",
        history: "pass",
        forms: "pass",
        eventCivilTime: "pass",
        horizontalOverflow: scrollWidth,
        pageErrors: errors,
      },
      null,
      2,
    )}\n`,
  );
});
