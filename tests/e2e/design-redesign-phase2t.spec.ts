import { mkdirSync } from "node:fs";
import path from "node:path";

import { expect, test, type Page, type TestInfo } from "@playwright/test";

const artifactRoot = path.resolve("artifacts/design-redesign-phase-2t");
mkdirSync(artifactRoot, { recursive: true });

function viewportName(testInfo: TestInfo): string {
  return testInfo.project.name.replace(/^(desktop|tablet|mobile)-/, "");
}

async function expectNoHorizontalOverflow(page: Page) {
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth + 1,
    ),
  ).toBe(true);
}

async function expectHealthyPage(page: Page) {
  await expect(page.locator("body")).not.toBeEmpty();
  await expect(
    page.locator(
      "[data-nextjs-dialog], .vite-error-overlay, #webpack-dev-server-client-overlay",
    ),
  ).toHaveCount(0);
  await expectNoHorizontalOverflow(page);
}

async function capture(page: Page, filename: string) {
  await page.screenshot({
    animations: "disabled",
    caret: "initial",
    path: path.join(artifactRoot, filename),
  });
}

async function chooseNonRecommendationContext(page: Page) {
  const viewport = page.viewportSize();
  if (!viewport) throw new Error("A fixed viewport is required for the map walkthrough.");
  // Lithuanian National Drama Theatre is a contextual record, projected from its
  // verified coordinate at the review map's fixed zoom 13.3 / pitch 0 / bearing 0.
  await page.locator("canvas.mapboxgl-canvas").click({
    position: { x: viewport.width / 2 - 43, y: viewport.height / 2 + 37 },
  });
  await expect(
    page.getByRole("heading", { name: "Lithuanian National Drama Theatre" }),
  ).toBeVisible();
}

async function chooseRenderedBuilding(page: Page) {
  const canvas = page.locator("canvas.mapboxgl-canvas");
  const box = await canvas.boundingBox();
  if (!box) throw new Error("The contribution map canvas is not rendered.");
  const candidates = [0.18, 0.3, 0.42, 0.58, 0.7, 0.82].flatMap((x) =>
    [0.2, 0.34, 0.48, 0.62, 0.76].map((y) => [x, y] as const),
  );
  for (const [x, y] of candidates) {
    await canvas.click({ position: { x: box.width * x, y: box.height * y } });
    const buildingButton = page.getByRole("button", { name: "Use this building" });
    if (await buildingButton.isVisible()) {
      await buildingButton.click();
      return;
    }
  }
  throw new Error("No rendered Standard building was selectable at the sampled points.");
}

test.describe("Phase 2T review-only prototype", () => {
  test("required viewport evidence matrix", async ({ page }, testInfo) => {
    const name = viewportName(testInfo);

    await page.goto("/design-review/v2");
    await expect(page.getByRole("heading", { name: "Near Elsewhere" })).toBeVisible();
    await expect(page.locator("[class*='homeImageLine'] img")).toHaveCount(5);
    await expectHealthyPage(page);
    await capture(page, `home-${name}.png`);

    await page.goto("/design-review/v2/explore");
    const explore = page.locator("[data-map-places='100']");
    const map = page.locator(".mapbox-spatial-surface");
    await expect(explore).toHaveAttribute("data-map-recommendations", "9");
    await expect(explore).toHaveAttribute("data-map-pitch", "0");
    await expect(explore).toHaveAttribute("data-map-bearing", "0");
    await expect(map).toHaveAttribute("data-map-status", "ready");
    await expect(map).toHaveAttribute("data-map-beacons", "100");
    await expect(map).toHaveAttribute("data-map-visible-beacons", /^(6|9)$/);
    await expect(page.locator(".world-scene")).toHaveCount(1);
    await expect(page.locator(".mapbox-beacon-host")).toHaveCount(9);
    await expectHealthyPage(page);
    await capture(page, `explore-${name}.png`);
    if (name === "1440x900") {
      await capture(page, "explore-dense-city-context-1440x900.png");
    }

    await page.goto("/design-review/v2/vilnius");
    await expect(page.locator("[data-place-count='100']").first()).toBeVisible();
    await expect(page.locator("[class*='livingIndexNames'] > li")).toHaveCount(100);
    await expect(page.locator("[class*='mobilePlaceSequence'] > li")).toHaveCount(100);
    await expect(page.getByText(/Field Record/i)).toHaveCount(0);
    await expectHealthyPage(page);
    await capture(page, `places-${name}.png`);

    if (name === "1440x900" || name === "390x844") {
      await page.goto("/design-review/v2/contribute");
      await expect(
        page.getByRole("heading", { name: "Show us a Vilnius worth returning to." }),
      ).toBeVisible();
      await capture(page, `contribution-intro-${name}.png`);
    }
    await page.goto("/design-review/v2/contribute#contribution-location");
    await expect(
      page.getByRole("heading", { name: "Choose the exact location." }),
    ).toBeVisible();
    await expect(page.locator("[class*='phase2tLocationPicker']")).toHaveAttribute(
      "data-ready",
      "true",
    );
    await expectHealthyPage(page);
    await capture(page, `location-${name}.png`);
  });

  test("desktop review walkthrough", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop-1440x900");

    await page.goto("/design-review/v2");
    await page.getByRole("link", { name: /MO Museum.*explore Vilnius/i }).click();
    await expect(page.locator("[data-map-places='100']")).toBeVisible();
    await page.goto("/design-review/v2");
    const menuButton = page.getByRole("button", { name: /^Menu$/i });
    await menuButton.click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await capture(page, "navigation-1440x900.png");
    await page.keyboard.press("Escape");
    await expect(menuButton).toBeFocused();

    await page.getByRole("button", { name: "Search" }).click();
    const search = page.getByRole("searchbox", { name: "Search Vilnius" });
    await search.fill("MO Museum");
    await expect(
      page.locator("[class*='searchResults'] strong").filter({ hasText: "MO Museum" }),
    ).toBeVisible();
    await search.fill("botanical");
    await expect(
      page.getByText("Vilnius University Botanical Garden, Kairėnai", { exact: true }),
    ).toBeVisible();
    await capture(page, "search-long-name-1440x900.png");

    await page.goto("/design-review/v2/explore");
    await expect(page.locator(".mapbox-spatial-surface")).toHaveAttribute(
      "data-map-status",
      "ready",
    );
    await expect(page.locator(".mapbox-spatial-surface")).toHaveAttribute(
      "data-map-beacons",
      "100",
    );
    await chooseNonRecommendationContext(page);
    await expect(page.getByRole("button", { name: "Close selected place" })).toBeVisible();
    await capture(page, "explore-selected-1440x900.png");
    await page.getByRole("button", { name: "Close selected place" }).click();
    await page.getByRole("button", { name: "Ways" }).click();
    await expect(page.getByRole("heading", { name: "Choose a feeling." })).toBeVisible();
    await expect(page.locator(".world-scene")).toHaveCount(1);
    await capture(page, "explore-ways-1440x900.png");
    await page.getByRole("link", { name: "Quiet", exact: true }).click();
    await expect(page.locator("[class*='exploreContext']")).toContainText("Quiet");

    await page.getByRole("link", { name: "Browse places" }).click();
    const nextPlace = page.getByRole("button", { name: "Next place" });
    for (let index = 0; index < 10; index += 1) await nextPlace.click();
    await capture(page, "places-mid-list-1440x900.png");
    const longName = page.getByRole("link", {
      name: "Open Vilnius University Botanical Garden, Kairėnai",
    });
    await longName.focus();
    await expect(longName.locator("..")).toHaveAttribute("data-active", "true");
    await capture(page, "places-long-name-1440x900.png");

    await page.getByRole("button", { name: /^Menu$/i }).click();
    await page
      .getByRole("dialog")
      .getByRole("link", { name: "Collections", exact: true })
      .click();
    await capture(page, "collection-closed-1440x900.png");
    await page.getByRole("button", { name: /Open the collection/ }).click();
    await expect(
      page.getByRole("link", { name: "Meet this place ↗" }).first(),
    ).toBeVisible();
    await capture(page, "collection-open-1440x900.png");

    await page
      .getByRole("navigation", { name: "Primary navigation" })
      .getByRole("link", { name: "Explore" })
      .click();
    await page.getByRole("button", { name: /^Menu$/i }).click();
    await page
      .getByRole("dialog")
      .getByRole("link", { name: "Contribute", exact: true })
      .click();
    await page.getByRole("textbox", { name: "Public place name" }).fill("Test place");
    await page.getByRole("combobox", { name: "Editorial category" }).selectOption("art");
    await page
      .getByRole("textbox", { name: "Address or precise location note" })
      .fill("Precise location to verify");
    await page
      .getByRole("navigation", { name: "Contribution sections" })
      .getByRole("link", { name: "Location" })
      .click();
    await expect(page.locator("[class*='phase2tLocationPicker']")).toHaveAttribute(
      "data-ready",
      "true",
    );
    await chooseRenderedBuilding(page);
    await expect(page.getByText("Building footprint", { exact: true })).toBeVisible();
    await capture(page, "location-building-1440x900.png");
    await page.getByRole("button", { name: "Change location" }).click();
    await page.getByRole("button", { name: "Use map centre" }).click();
    await page.getByRole("button", { name: "Use this point" }).click();
    await expect(page.getByText("Map point", { exact: true })).toBeVisible();
    await capture(page, "location-confirmed-1440x900.png");

    await page.goto("/design-review/v2/content-audit");
    await expect(page.locator("[data-audit-count='100']")).toBeVisible();
    await expect(page.locator("tbody tr")).toHaveCount(100);
    await capture(page, "content-audit-1440x900.png");
  });

  test("mobile selection and location flow", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "mobile-390x844");

    await page.goto("/design-review/v2");
    await page.getByRole("button", { name: "Search" }).click();
    await page.getByRole("searchbox", { name: "Search Vilnius" }).fill("MO Museum");
    await expect(
      page.locator("[class*='searchResults'] strong").filter({ hasText: "MO Museum" }),
    ).toBeVisible();
    await capture(page, "search-390x844.png");

    await page.goto("/design-review/v2/explore");
    await expect(page.locator(".mapbox-spatial-surface")).toHaveAttribute(
      "data-map-status",
      "ready",
    );
    await expect(page.locator(".mapbox-spatial-surface")).toHaveAttribute(
      "data-map-beacons",
      "100",
    );
    await chooseNonRecommendationContext(page);
    await expect(page.getByRole("button", { name: "Close selected place" })).toBeVisible();
    await expectHealthyPage(page);
    await capture(page, "explore-selected-390x844.png");
    await page.getByRole("button", { name: "Close selected place" }).click();
    await page.getByRole("button", { name: "Ways" }).click();
    await expect(page.getByRole("heading", { name: "Choose a feeling." })).toBeVisible();
    await capture(page, "explore-ways-390x844.png");

    await page.goto("/design-review/v2/collection/four-versions-of-vilnius-collection");
    await capture(page, "collection-closed-390x844.png");

    await page.goto("/design-review/v2/contribute#contribution-location");
    await expect(page.locator("[class*='phase2tLocationPicker']")).toHaveAttribute(
      "data-ready",
      "true",
    );
    await page.getByRole("button", { name: "Use map centre" }).click();
    await page.getByRole("button", { name: "Use this point" }).click();
    await expect(page.getByRole("button", { name: "Continue" })).toBeEnabled();
    await expectHealthyPage(page);
    await capture(page, "location-confirmed-390x844.png");
  });

  test("reduced motion removes authored movement", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop-1440x900");
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/design-review/v2/explore", { waitUntil: "domcontentloaded" });
    const searchingLine = page.locator("[class*='searchingLine']");
    await expect(searchingLine).toBeAttached();
    await expect(searchingLine).toHaveCSS("animation-name", "none");
    await capture(page, "reduced-motion-1440x900.png");
  });

  test("real map loading line is visible without a fake delay", async ({
    page,
  }, testInfo) => {
    test.skip(
      testInfo.project.name !== "desktop-1440x900" &&
        testInfo.project.name !== "mobile-390x844",
    );
    let delayed = false;
    await page.route("https://api.mapbox.com/**", async (route) => {
      if (!delayed) {
        delayed = true;
        await new Promise((resolve) => setTimeout(resolve, 1_500));
      }
      await route.continue();
    });
    await page.goto("/design-review/v2/explore", { waitUntil: "domcontentloaded" });
    await expect(
      page.locator("[class*='citySearching'][data-active='true']"),
    ).toBeVisible();
    await capture(page, `loading-${viewportName(testInfo)}.png`);
  });
});
