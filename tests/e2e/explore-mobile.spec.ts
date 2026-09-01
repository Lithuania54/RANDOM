import { expect, test, type Locator, type Page } from "@playwright/test";

async function openExplore(page: Page) {
  await page.goto("/explore");
  await expect(page.locator(".explore-experience")).toBeVisible();
  await expect(page.locator('[data-map-status="ready"]')).toBeVisible();
  await expect(page.locator("canvas")).toHaveCount(1);
}

async function dragSheetHandle(page: Page, handle: Locator, verticalDistance: number) {
  const box = await handle.boundingBox();
  if (!box) throw new Error("The mobile sheet handle has no visible bounds.");

  const startX = box.x + box.width / 2;
  const startY = box.y + box.height / 2;
  await page.mouse.move(startX, startY);
  await page.mouse.down();
  await page.mouse.move(startX, startY + verticalDistance, { steps: 5 });
  await page.mouse.up();
}

test("keeps one map through mobile rail, sheet, and browser-back states", async ({
  page,
}) => {
  await openExplore(page);
  const root = page.locator(".explore-experience");
  const map = page.locator('[data-map-status="ready"]');

  const firstActiveId = await root.getAttribute("data-active-discovery");
  await page.getByRole("button", { name: "Next ranked discovery" }).click();
  await expect(root).toHaveAttribute("data-selected", "false");
  await expect(root).not.toHaveAttribute("data-active-discovery", firstActiveId ?? "");

  await page.locator('.mobile-discovery-rail__card[data-active="true"] button').click();
  await expect(root).toHaveAttribute("data-selected", "true");
  await expect(root).toHaveAttribute("data-sheet-state", "partial");
  await expect(map).toHaveAttribute("data-map-initializations", "1");

  const handle = page.getByRole("button", {
    name: "Expand selected discovery to full details",
  });
  await dragSheetHandle(page, handle, -88);
  await expect(root).toHaveAttribute("data-sheet-state", "full");
  await expect(map).toHaveAttribute("data-map-initializations", "1");

  await page.goBack();
  await expect(root).toHaveAttribute("data-selected", "true");
  await expect(root).toHaveAttribute("data-sheet-state", "partial");
  await dragSheetHandle(
    page,
    page.getByRole("button", { name: "Expand selected discovery to full details" }),
    88,
  );
  await expect(root).toHaveAttribute("data-sheet-state", "peek");
  await page
    .getByRole("button", { name: "Expand selected discovery to partial details" })
    .press("Enter");
  await expect(root).toHaveAttribute("data-sheet-state", "partial");
  await page.goBack();
  await expect(root).toHaveAttribute("data-selected", "false");
  await expect(page.locator("canvas")).toHaveCount(1);
  await expect(map).toHaveAttribute("data-map-initializations", "1");
});

test("moves through the Journey line and keeps found progress local", async ({ page }) => {
  await openExplore(page);
  const root = page.locator(".explore-experience");
  const map = page.locator('[data-map-status="ready"]');

  await page.getByRole("button", { name: /Make me a journey/ }).click();
  await expect(root).toHaveAttribute("data-mode", "journey");
  await expect(root).toHaveAttribute("data-selected", "false");

  await page.getByRole("button", { name: "Open next stop" }).click();
  await expect(root).toHaveAttribute("data-selected", "true");
  await expect(page.getByRole("button", { name: "Mark found" })).toBeVisible();

  await page.getByRole("button", { name: "Mark found" }).click();
  await expect(page.getByRole("button", { name: "Found" })).toBeVisible();
  await page.getByRole("button", { name: /Continue to next stop/ }).click();
  await expect(page.getByText("Stop 2 of 4")).toBeVisible();
  await expect(map).toHaveAttribute("data-map-initializations", "1");

  await page.getByRole("button", { name: "Close selected discovery" }).click();
  await expect(root).toHaveAttribute("data-selected", "false");
  await page.getByRole("button", { name: "Exit journey" }).click();
  await expect(root).toHaveAttribute("data-mode", "browse");
  await expect(page.locator("canvas")).toHaveCount(1);
  await expect(map).toHaveAttribute("data-map-initializations", "1");
});
