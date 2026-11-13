import path from "node:path";

import { expect, test, type Page, type TestInfo } from "@playwright/test";

const artifactRoot = path.resolve("artifacts/design-redesign-phase-2s");

type ReviewWidth = "1440" | "1280" | "1024" | "768" | "390" | "320";

function widthName(testInfo: TestInfo): ReviewWidth {
  return testInfo.project.name.replace(/^(desktop|mobile)-/, "") as ReviewWidth;
}

async function expectNoHorizontalOverflow(page: Page) {
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth + 1,
    ),
  ).toBe(true);
}

async function capture(page: Page, filename: string) {
  await page.screenshot({ caret: "initial", path: path.join(artifactRoot, filename) });
}

test.describe("Phase 2S review-only prototype", () => {
  test("responsive shell and supporting pages remain usable", async ({
    page,
  }, testInfo) => {
    const width = widthName(testInfo);
    await page.goto("/design-review/v2");
    await expect(page.getByRole("heading", { name: "Near Elsewhere" })).toBeVisible();
    await expectNoHorizontalOverflow(page);
    if (width === "1440" || width === "390") await capture(page, `home-${width}.png`);

    const menuButton = page.getByRole("button", { name: /^Menu$/i });
    await menuButton.click();
    await expect(page.getByRole("dialog")).toBeVisible();
    if (width === "1440" || width === "390") await capture(page, `nav-open-${width}.png`);
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).not.toBeVisible();
    await expect(menuButton).toBeFocused();

    if (width === "1440") {
      await page.getByRole("button", { name: "Search" }).click();
      await page.getByRole("searchbox", { name: "Search Vilnius" }).fill("quiet");
      await expect(page.getByText(/places found/)).toBeVisible();
      await capture(page, "search-open-1440.png");
      await page.keyboard.press("Escape");
    }

    await page.goto("/design-review/v2/vilnius");
    await expect(page.locator("[data-place-count='26']").first()).toBeVisible();
    await expectNoHorizontalOverflow(page);

    await page.goto("/design-review/v2/contribute");
    await expect(
      page.getByRole("heading", { name: "Show us a Vilnius worth returning to." }),
    ).toBeVisible();
    await expectNoHorizontalOverflow(page);
    if (width === "1440" || width === "390") {
      await capture(page, `contribution-${width}.png`);
    }

    await page.goto("/design-review/v2/collection/four-versions-of-vilnius-collection");
    await expect(
      page.getByRole("heading", { name: "Four versions of Vilnius" }),
    ).toBeVisible();
    await expectNoHorizontalOverflow(page);
    if (width === "1440" || width === "390") {
      await capture(page, `collection-closed-${width}.png`);
    }
  });

  test("real readiness owns the searching line and reduced motion is static", async ({
    page,
  }, testInfo) => {
    const width = widthName(testInfo);
    test.skip(width !== "1440" && width !== "390");
    let delayed = false;
    await page.route("https://api.mapbox.com/**", async (route) => {
      if (!delayed) {
        delayed = true;
        await new Promise((resolve) => setTimeout(resolve, 1_800));
      }
      await route.continue();
    });
    await page.goto("/design-review/v2/explore", { waitUntil: "domcontentloaded" });
    const searching = page.locator("[data-active='true']").filter({
      hasText: "Searching Vilnius",
    });
    await expect(searching).toBeVisible();
    await capture(page, `loading-${width}.png`);

    if (width === "1440") {
      await page.emulateMedia({ reducedMotion: "reduce" });
      const animationName = await page
        .locator("[class*='searchingLine']")
        .evaluate((element) => getComputedStyle(element).animationName);
      expect(animationName).toBe("none");
      await capture(page, "loading-reduced-1440.png");
    }
  });

  test("all 26 places are browsable through desktop and native mobile progression", async ({
    page,
  }, testInfo) => {
    const width = widthName(testInfo);
    test.skip(width !== "1440" && width !== "390");
    await page.goto("/design-review/v2/vilnius");
    await expect(page.locator("[data-place-count='26']").first()).toBeVisible();
    await expect(page.locator("[class*='livingIndexNames'] > li")).toHaveCount(26);
    await expect(page.locator("[class*='mobilePlaceSequence'] > li")).toHaveCount(26);
    await expectNoHorizontalOverflow(page);

    if (width === "1440") {
      await capture(page, "places-index-1440.png");
      const initial = await page
        .locator("[class*='livingIndexMeta'] p")
        .first()
        .textContent();
      await page.getByRole("link", { name: "Open MO Museum" }).press("ArrowDown");
      await expect(page.locator("[class*='livingIndexMeta'] p").first()).not.toHaveText(
        initial ?? "",
      );
      const openGallery = page.getByRole("link", { name: "Open Open Gallery" });
      await openGallery.hover();
      await expect(openGallery.locator("..")).toHaveAttribute("data-active", "true");
      await capture(page, "places-active-1440.png");
    } else {
      await expect(
        page.locator("[class*='mobilePlaceSequence'] > li").first(),
      ).toBeVisible();
      await capture(page, "places-mobile-390.png");
    }
  });

  test("Explore keeps one map across 26 places, two candidates, Ways, and selection", async ({
    page,
  }, testInfo) => {
    const width = widthName(testInfo);
    await page.goto("/design-review/v2/explore?compare=1");
    const explore = page.locator("[data-map-places='26']");
    const map = page.locator(".mapbox-spatial-surface");
    await expect(explore).toHaveAttribute("data-map-recommendations", "9");
    await expect(map).toHaveAttribute("data-map-status", "ready");
    await expect(page.locator(".world-scene")).toHaveCount(1);
    await expect(map).toHaveAttribute("data-map-initializations", "1");
    const searching = page.locator("[class*='citySearching']");
    await expect(searching).toHaveAttribute("data-active", "false");
    await expect(searching).toBeHidden();
    await expectNoHorizontalOverflow(page);

    if (width === "1440" || width === "390") await capture(page, `map-a-${width}.png`);

    if (width === "1440") {
      await page.getByRole("button", { name: /B · Atmospheric/ }).click();
      await expect(explore).toHaveAttribute("data-candidate", "B");
      await expect(map).toHaveAttribute("data-treatment", "printed-pocket");
      await expect(page.locator(".world-scene")).toHaveCount(1);
      await expect(map).toHaveAttribute("data-map-initializations", "1");
      await capture(page, "map-b-1440.png");

      await page.getByRole("button", { name: /A · Editorial/ }).click();
      await page.locator(".beacon").first().click();
      await expect(
        page.getByRole("button", { name: "Close selected place" }),
      ).toBeVisible();
      await expect(page.locator(".world-scene")).toHaveCount(1);
      await capture(page, "explore-selected-1440.png");
      await page.getByRole("button", { name: "Close selected place" }).click();

      await page.getByRole("button", { name: "Ways" }).click();
      await expect(page.getByRole("heading", { name: "Choose a feeling." })).toBeVisible();
      await expect(page.locator(".world-scene")).toHaveCount(1);
      await capture(page, "explore-ways-1440.png");
    }
  });

  test("collection object opens without changing its authored order", async ({
    page,
  }, testInfo) => {
    test.skip(widthName(testInfo) !== "1440");
    await page.goto("/design-review/v2/collection/four-versions-of-vilnius-collection");
    await page.getByRole("button", { name: /Open the collection/ }).click();
    await expect(
      page.getByRole("link", { name: "Meet this place ↗" }).first(),
    ).toBeVisible();
    await capture(page, "collection-open-1440.png");
  });
});
