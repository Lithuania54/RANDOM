import { mkdir } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";

const base = "/design-review/v2";
const evidence = "artifacts/design-redesign-visual-direction/screenshots";
async function fits(page: Page) {
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
  ).toBe(true);
  await expect(page.locator("[data-nextjs-dialog]")).toHaveCount(0);
}
async function shot(page: Page, name: string) {
  await page.evaluate(() => document.fonts.ready);
  await expect
    .poll(() =>
      page.locator("img").evaluateAll((images) =>
        images.every((image) => {
          const rect = image.getBoundingClientRect();
          if (!rect.width || !rect.height || rect.bottom <= 0 || rect.top >= innerHeight)
            return true;
          return (
            image instanceof HTMLImageElement && image.complete && image.naturalWidth > 0
          );
        }),
      ),
    )
    .toBe(true);
  await page.waitForTimeout(700);
  await fits(page);
  await page.screenshot({ path: `${evidence}/${name}-${page.viewportSize()!.width}.png` });
}

test("six-page visual matrix and native interactions", async ({ page }) => {
  await mkdir(evidence, { recursive: true });
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(base);
  await page.evaluate(() => document.fonts.ready);
  await shot(page, "home");
  await expect(page.locator("[data-editorial-mark]")).toHaveCount(8);
  await expect(page.getByRole("link", { name: "Collections" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Search" })).toHaveCount(0);
  const portal = page.getByRole("link", { name: /Follow the city/i });
  await expect(portal).toHaveAttribute("href", `${base}/explore`);
  for (const label of ["Browse every place", "Quiet", "Art", "Outside", "This week"]) {
    await expect(
      page.locator("main").getByRole("link", { name: label, exact: true }),
    ).toBeInViewport();
  }
  const menu = page.getByRole("button", { name: "Menu", exact: true });
  await menu.click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(menu).toBeFocused();

  await page.goto(`${base}/vilnius`);
  await page.evaluate(() => document.fonts.ready);
  await shot(page, "places");
  const rows = page.getByRole("list", { name: "Vilnius places" }).locator(":scope > li");
  await expect(rows).toHaveCount(192);
  await page.mouse.move(page.viewportSize()!.width - 40, 450);
  await page.mouse.wheel(0, 550);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(100);
  for (const name of [
    "Energy and Technology Museum",
    "Bastion of the Vilnius Defence Wall",
    "Vilnius University Botanical Garden",
    "Lukiškės Prison 2.0",
    "Užupis Art Incubator",
  ]) {
    const row = rows
      .filter({
        has: page.getByRole("heading", {
          name: new RegExp(name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")),
        }),
      })
      .first();
    await row.scrollIntoViewIfNeeded();
    await row.locator("a").focus();
    const geometry = await row.locator("h2").evaluate((heading) => {
      const title = heading.getBoundingClientRect();
      const purpose = heading.nextElementSibling!.getBoundingClientRect();
      return {
        right: title.right,
        width: innerWidth,
        bottom: title.bottom,
        purposeTop: purpose.top,
      };
    });
    expect(geometry.right).toBeLessThanOrEqual(geometry.width);
    expect(geometry.bottom).toBeLessThanOrEqual(geometry.purposeTop + 1);
    await fits(page);
  }
  await shot(page, "places-long-name");

  let release!: () => void;
  const hold = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/api.mapbox.com/styles/**", async (route) => {
    await hold;
    await route.continue();
  });
  await page.goto(`${base}/explore`);
  const loading = page.locator('[class*="__citySearching"]');
  await expect(loading).toBeVisible();
  await expect(loading.locator("img")).toHaveCount(24);
  await page.waitForFunction(() =>
    Array.from(document.querySelectorAll('[class*="__citySearching"] img'))
      .slice(0, 4)
      .every((image) => (image as HTMLImageElement).naturalWidth > 0),
  );
  await shot(page, "loading");
  release();
  await expect(page.locator('article[data-map-status="ready"]')).toBeVisible();
  await expect(loading).toBeHidden();
  await page.waitForTimeout(3000);
  await expect(page.locator(".mapboxgl-canvas")).toHaveCount(1);
  await expect(page.locator("article[data-map-pitch]")).toHaveAttribute(
    "data-map-pitch",
    "52",
  );
  await expect(page.getByRole("button", { name: "Street map" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: /Browse places/ })).toHaveCount(0);
  await expect(page.locator('button[data-photo-landmark="true"]')).toHaveCount(7);
  const landmark = page.locator(
    'button[data-photo-landmark="true"][aria-label^="Church of St. Anne"]',
  );
  await landmark.focus();
  await page.keyboard.press("Enter");
  await expect(
    page.getByRole("heading", { name: "Church of St. Anne, Vilnius", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Close selected place" }).click();
  await shot(page, "explore");
  await page.getByRole("button", { name: "Ways", exact: false }).first().click();
  await expect(page.getByRole("heading", { name: "Choose a feeling." })).toBeVisible();
  await page.locator("#explore-ways ol button").first().click();
  await expect(page.locator("#explore-ways")).toBeHidden();
  await expect(page.getByRole("link", { name: "Open place ↗" })).toBeVisible();
  await shot(page, "explore-selected");
  await page.getByRole("button", { name: "Close selected place" }).click();

  await page.goto(`${base}/events`);
  await expect(page.getByRole("heading", { name: "Events", exact: true })).toBeVisible();
  await expect(page.locator("[data-editorial-mark]")).toHaveCount(4);
  await expect(
    page.locator('section[aria-labelledby="featured-events-title"] img'),
  ).toHaveCount(8);
  await shot(page, "events");

  await page.goto(`${base}/contribute`);
  await shot(page, "contribution");
  await page.getByRole("link", { name: /Location/ }).click();
  const centre = page.getByRole("button", { name: "Use map centre" });
  await expect(centre).toBeEnabled();
  await centre.click();
  await page.getByRole("button", { name: "Use this point" }).click();
  await expect(
    page.getByRole("button", { name: "Send for owner review" }),
  ).toBeDisabled();
  await shot(page, "contribution-location");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(
    page.getByRole("button", { name: "Send for owner review" }),
  ).toBeDisabled();
  expect(errors).toEqual([]);
});
