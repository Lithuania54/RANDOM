import path from "node:path";

import { expect, test, type Page, type TestInfo } from "@playwright/test";

const artifactRoot = path.resolve("artifacts/design-redesign-phase-2r");

function viewportName(testInfo: TestInfo): "1440" | "390" | "320" {
  if (testInfo.project.name === "desktop-1440") return "1440";
  if (testInfo.project.name === "mobile-390") return "390";
  return "320";
}

async function expectNoHorizontalOverflow(page: Page) {
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth + 1,
    ),
  ).toBe(true);
}

async function capture(page: Page, filename: string) {
  await page.screenshot({
    caret: "initial",
    path: path.join(artifactRoot, filename),
  });
}

test.describe("Phase 2R design-review surfaces", () => {
  test("Home and global menu are keyboard-operable", async ({ page }, testInfo) => {
    const viewport = viewportName(testInfo);
    await page.goto("/design-review/v2");
    await expect(page.getByRole("heading", { name: "Near Elsewhere" })).toBeVisible();
    await expectNoHorizontalOverflow(page);
    await capture(page, `home-${viewport}.png`);

    const menuButton = page.getByRole("button", { name: "City menu" });
    await menuButton.click();
    await expect(page.getByRole("dialog")).toBeVisible();
    if (viewport !== "320") {
      await capture(page, `home-nav-open-${viewport}.png`);
    }
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).not.toBeVisible();
    await expect(menuButton).toBeFocused();
  });

  test("Places couples the active index and evidence", async ({ page }, testInfo) => {
    const viewport = viewportName(testInfo);
    await page.goto("/design-review/v2/vilnius");
    await expect(page.getByRole("heading", { name: "Places" })).toBeVisible();
    await expectNoHorizontalOverflow(page);
    await capture(page, `places-${viewport}.png`);

    if (viewport === "1440") {
      await page.getByRole("link", { name: "Open Gallery", exact: true }).hover();
      await expect(page.getByRole("heading", { name: "Open Gallery" })).toBeVisible();
      await capture(page, "places-active-1440.png");
    }
  });

  test("Contribution remains a native-scroll vertical story", async ({
    page,
  }, testInfo) => {
    const viewport = viewportName(testInfo);
    await page.goto("/design-review/v2/contribute");
    await expect(
      page.getByRole("heading", { name: "Show us the Vilnius you return to." }),
    ).toBeVisible();
    await expectNoHorizontalOverflow(page);
    await capture(page, `contribution-${viewport}.png`);

    if (viewport === "1440") {
      await page
        .getByRole("heading", { name: "What can a visitor actually verify?" })
        .scrollIntoViewIfNeeded();
      await page.waitForTimeout(250);
      await capture(page, "contribution-mid-1440.png");
    }
  });

  test("Collection exposes a real closed and open object state", async ({
    page,
  }, testInfo) => {
    const viewport = viewportName(testInfo);
    await page.goto("/design-review/v2/collection/four-versions-of-vilnius-collection");
    await expect(
      page.getByRole("heading", { name: "Four versions of Vilnius" }),
    ).toBeVisible();
    await expectNoHorizontalOverflow(page);
    if (viewport !== "320") {
      await capture(page, `collection-closed-${viewport}.png`);
    }

    if (viewport === "1440") {
      await page.getByRole("button", { name: /Open the collection/ }).click();
      await expect(
        page.getByRole("link", { name: "Meet this place ↗" }).first(),
      ).toBeVisible();
      await capture(page, "collection-open-1440.png");
    }
  });

  test("Explore retains one map across ways and selected-place states", async ({
    page,
  }, testInfo) => {
    const viewport = viewportName(testInfo);
    await page.goto("/design-review/v2/explore");
    const map = page.locator(".mapbox-spatial-surface");
    await expect(map).toHaveAttribute("data-map-status", "ready");
    await expect(page.locator(".world-scene")).toHaveCount(1);
    await expect(map).toHaveAttribute("data-map-initializations", "1");
    await expectNoHorizontalOverflow(page);
    await capture(page, `explore-${viewport}.png`);

    if (viewport === "1440") {
      await page.getByRole("button", { name: "MO Museum", exact: true }).click();
      await expect(page).toHaveURL(/selected=mo-museum/);
      await expect(page.getByRole("heading", { name: "MO Museum" })).toBeVisible();
      await expect(page.locator(".world-scene")).toHaveCount(1);
      await capture(page, "explore-selected-1440.png");
      await page.getByRole("button", { name: "Close selected place" }).click();

      await page.getByRole("button", { name: /Ways into the city/ }).click();
      await expect(
        page.getByRole("heading", { name: "How do you want to move?" }),
      ).toBeVisible();
      await expect(page.locator(".world-scene")).toHaveCount(1);
      await capture(page, "explore-ways-open-1440.png");
    }
  });
});
