import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { expect, test, type Page } from "@playwright/test";
import {
  createConfirmedUser,
  deleteUserByEmail,
  makeIdentity,
  waitForMailLink,
  type LocalTestIdentity,
} from "../stage6/local-auth";
const evidenceRoot = process.env.STAGE12_EVIDENCE_ROOT
  ? path.join(process.env.STAGE12_EVIDENCE_ROOT, "stage-9")
  : (process.env.STAGE9_EVIDENCE_ROOT ?? "artifacts/stage-9");
const evidence = path.resolve(evidenceRoot, "screenshots");
mkdirSync(evidence, { recursive: true });
async function signIn(
  page: Page,
  identity: LocalTestIdentity,
  returnTo = "/explore?selected=uzupis-art-incubator",
) {
  await page.goto(`/sign-in?returnTo=${encodeURIComponent(returnTo)}`);
  await page.getByLabel("Email").fill(identity.email);
  await page.getByLabel("Password", { exact: true }).fill(identity.password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect.poll(() => new URL(page.url()).pathname).toBe(returnTo.split("?")[0]);
}
async function capture(page: Page, name: string) {
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({
    path: path.join(evidence, `${name}.png`),
    fullPage: false,
    caret: "initial",
  });
}
async function mapReady(page: Page) {
  const map = page.locator('[data-map-status="ready"]');
  await expect(map).toBeVisible({ timeout: 30000 });
  if (await page.locator(".discovery-detail").count())
    await expect(map).not.toHaveAttribute("data-map-last-move-ms", "pending");
}

test("A/B/E — persistent save, account list, unsave and one map across detail history", async ({
  page,
}) => {
  const identity = makeIdentity("SavedFlow");
  await createConfirmedUser(identity);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  try {
    await signIn(page, identity);
    await mapReady(page);
    await expect(
      page.getByRole("button", { name: "Save place", exact: true }),
    ).toBeVisible();
    await capture(page, "01-desktop-unsaved");
    await page.evaluate(() => {
      document
        .querySelector(".mapboxgl-canvas")
        ?.setAttribute("data-continuity-token", "stage9");
    });
    const before = await page
      .locator(".explore-experience")
      .getAttribute("data-active-discovery");
    await page.getByRole("button", { name: "Save place", exact: true }).click();
    await expect(page.getByText("Saved to your places.")).toBeVisible();
    await capture(page, "02-desktop-saved");
    await page.getByRole("link", { name: "Open place page" }).click();
    await expect(page).toHaveURL(/\/discoveries\/uzupis-art-incubator$/);
    await expect(page.locator(".explore-experience")).toHaveAttribute(
      "data-durable-detail",
      "true",
    );
    await page.goBack();
    await expect(page.locator(".explore-experience")).toHaveAttribute(
      "data-active-discovery",
      before!,
    );
    await expect(page.getByRole("button", { name: "Remove from saved" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await page.goForward();
    await expect(page).toHaveURL(/\/discoveries\/uzupis-art-incubator$/);
    await expect(page.locator('canvas[data-continuity-token="stage9"]')).toHaveCount(1);
    await page.goBack();
    await expect(page).toHaveURL(/\/explore\?selected=uzupis-art-incubator$/);
    await page.getByRole("button", { name: "Close selected discovery" }).click();
    await page.getByRole("button", { name: "Quiet", exact: true }).click();
    await page.getByRole("button", { name: /Make me a journey/ }).click();
    await expect(page.locator('[data-map-status="ready"]')).toHaveAttribute(
      "data-map-initializations",
      "1",
    );
    await expect(page.locator('canvas[data-continuity-token="stage9"]')).toHaveCount(1);
    await capture(page, "03-map-continuity-journey");
    await page.goto("/explore?selected=uzupis-art-incubator");
    await mapReady(page);
    await page.reload();
    await mapReady(page);
    await expect(page.getByRole("button", { name: "Remove from saved" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await page.goto("/account/saved");
    await expect(page.locator('[data-saved-place="uzupis-art-incubator"]')).toBeVisible();
    await capture(page, "04-account-saved");
    await page.getByRole("button", { name: "Remove from saved" }).click();
    await expect(page.locator("[data-saved-empty]")).toBeVisible();
    await page.reload();
    await expect(page.locator("[data-saved-empty]")).toBeVisible();
    await capture(page, "05-account-empty");
    expect(errors).toEqual([]);
  } finally {
    await page.goto("about:blank");
    await deleteUserByEmail(identity.email);
  }
});

test("C — anonymous save returns safely from authentication without auto-mutating", async ({
  page,
}) => {
  const identity = makeIdentity("SaveReturn");
  await createConfirmedUser(identity);
  try {
    await page.goto("/explore?lens=quiet&selected=open-gallery");
    await mapReady(page);
    await page.getByRole("button", { name: "Save place", exact: true }).click();
    await expect(page).toHaveURL(/\/sign-in\?returnTo=/);
    await capture(page, "06-anonymous-auth-handoff");
    await page.getByLabel("Email").fill(identity.email);
    await page.getByLabel("Password", { exact: true }).fill(identity.password);
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(page).toHaveURL(/save=ready/);
    await mapReady(page);
    await expect(page.getByText(/You’re back at your place/)).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Save place", exact: true }),
    ).toHaveAttribute("aria-pressed", "false");
    await capture(page, "07-auth-return-ready");
  } finally {
    await page.goto("about:blank");
    await deleteUserByEmail(identity.email);
  }
});

test("D/F — direct exact and no-photo details work without Mapbox; invalid slug is unavailable", async ({
  page,
}) => {
  await page.goto("/discoveries/uzupis-art-incubator");
  await expect(page.locator('[data-media-kind="exact-photo"]')).toBeVisible();
  await expect(page.locator(".mapboxgl-map")).toHaveCount(0);
  await expect(page.getByText("Why it fits")).toHaveCount(0);
  await capture(page, "08-direct-detail");
  await page.goto("/discoveries/open-gallery");
  await expect(page.getByText(/No place photograph published/)).toBeVisible();
  await expect(page.locator("[data-discovery-page] img")).toHaveCount(0);
  await capture(page, "09-fallback-detail");
  const response = await page.goto("/discoveries/not-a-canonical-place");
  expect(response?.status()).toBe(404);
  await expect(page.getByText("This place is unavailable.")).toBeVisible();
});

test("mobile — save remains usable at 390, 320 and landscape with sheet transitions", async ({
  page,
}) => {
  const identity = makeIdentity("SaveMobile");
  await createConfirmedUser(identity);
  try {
    await page.setViewportSize({ width: 390, height: 844 });
    await signIn(page, identity);
    await mapReady(page);
    await page.getByRole("button", { name: "Save place", exact: true }).click();
    await expect(page.getByRole("button", { name: "Remove from saved" })).toBeEnabled();
    await capture(page, "10-mobile-saved");
    for (const size of [
      { width: 390, height: 844 },
      { width: 320, height: 720 },
      { width: 844, height: 390 },
    ]) {
      await page.setViewportSize(size);
      const save = page.getByRole("button", { name: "Remove from saved" });
      await expect(save).toBeVisible();
      const box = await save.boundingBox();
      expect(box!.width).toBeGreaterThanOrEqual(44);
      expect(box!.height).toBeGreaterThanOrEqual(44);
      expect(box!.y + box!.height).toBeLessThanOrEqual(size.height);
      await page
        .getByRole("button", { name: "Expand selected discovery to full details" })
        .click();
      await expect(page.locator(".explore-experience")).toHaveAttribute(
        "data-sheet-state",
        "full",
      );
      await expect(save).toBeVisible();
      await capture(page, `11-mobile-${size.width}-full`);
      if (size.width === 390) {
        await page.getByRole("link", { name: "Open place page" }).click();
        await expect(page).toHaveURL(/\/discoveries\/uzupis-art-incubator$/);
        await page.goBack();
        await expect(page.locator(".explore-experience")).toHaveAttribute(
          "data-sheet-state",
          "full",
        );
        await expect(page.locator('[data-map-status="ready"]')).toHaveAttribute(
          "data-map-initializations",
          "1",
        );
      }
      await page
        .getByRole("button", { name: "Collapse selected discovery to partial details" })
        .click();
      const handle = page.locator(".discovery-detail__sheet-handle");
      const rect = await handle.boundingBox();
      await page.mouse.move(rect!.x + rect!.width / 2, rect!.y + rect!.height / 2);
      await page.mouse.down();
      await page.mouse.move(rect!.x + rect!.width / 2, rect!.y + 140, { steps: 8 });
      await page.mouse.up();
      await expect(page.locator(".explore-experience")).toHaveAttribute(
        "data-sheet-state",
        "peek",
      );
      await expect(save).toBeVisible();
      await capture(page, `12-mobile-${size.width}-peek`);
      await page
        .getByRole("button", { name: "Expand selected discovery to partial details" })
        .click();
    }
  } finally {
    await page.goto("about:blank");
    await deleteUserByEmail(identity.email);
  }
});

test("network failure — rollback and retry settle to durable state", async ({ page }) => {
  const identity = makeIdentity("SaveRetry");
  await createConfirmedUser(identity);
  try {
    await signIn(page, identity, "/discoveries/open-gallery");
    await page.route("**/discoveries/open-gallery", (route) =>
      route.request().method() === "POST" ? route.abort("failed") : route.continue(),
    );
    await page.getByRole("button", { name: "Save place", exact: true }).click();
    await expect(
      page.getByRole("button", { name: "Retry saved place update" }),
    ).toHaveAttribute("aria-pressed", "false");
    await capture(page, "13-save-failure");
    await page.unroute("**/discoveries/open-gallery");
    await page.getByRole("button", { name: "Retry saved place update" }).click();
    await expect(page.getByText("Saved to your places.")).toBeVisible();
    await page.reload();
    await expect(page.getByRole("button", { name: "Remove from saved" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  } finally {
    await page.goto("about:blank");
    await deleteUserByEmail(identity.email);
  }
});

test("review — expanded supply and saved-state specimens", async ({ page }) => {
  const readings: unknown[] = [];
  for (const profile of [
    "cold-start",
    "quiet-architecture",
    "experimental-art",
    "outdoor-active",
    "social-food",
  ]) {
    await page.goto(`/design-review/ranking?profile=${profile}`);
    await expect(page.getByText("26 / 26", { exact: true })).toBeVisible();
    await capture(page, `14-ranking-${profile}`);
    readings.push(
      await page
        .locator("main")
        .evaluate(
          (el, profile) => ({ profile, ms: (el as HTMLElement).dataset.totalRankingMs }),
          profile,
        ),
    );
  }
  writeFileSync(
    path.resolve(evidenceRoot, "browser-ranking-timings.json"),
    JSON.stringify(readings, null, 2),
  );
  await page.goto("/design-review/saved-places");
  await expect(page.getByRole("heading", { name: "Saved-place review" })).toBeVisible();
  await capture(page, "15-review-states");
});

test("new account — confirmation retains the safe Save destination", async ({ page }) => {
  const identity = makeIdentity("SaveSignup");
  try {
    await page.goto("/discoveries/open-gallery");
    await page.getByRole("button", { name: "Save place", exact: true }).click();
    await page.getByRole("link", { name: "Create an account" }).click();
    await page.getByLabel("Display name").fill(identity.displayName);
    await page.getByLabel("Email").fill(identity.email);
    await page.locator('input[name="password"]').fill(identity.password);
    await page.getByLabel("Confirm password").fill(identity.password);
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page.getByRole("status")).toContainText("Check your email");
    const confirmation = await waitForMailLink(identity.email, "signup");
    await page.goto(confirmation.link);
    await expect(page).toHaveURL(/\/discoveries\/open-gallery\?save=ready$/);
    await expect(page.getByText(/You’re back at your place/)).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Save place", exact: true }),
    ).toHaveAttribute("aria-pressed", "false");
    expect(
      (await page.context().cookies()).some(
        (cookie) => cookie.name === "discovery-auth-return",
      ),
    ).toBe(false);
    await capture(page, "16-signup-return");
  } finally {
    await page.goto("about:blank");
    await deleteUserByEmail(identity.email);
  }
});

test("cached Back refreshes private flags; warm saved-read cost is measured", async ({
  page,
}) => {
  const identity = makeIdentity("SaveFresh");
  await createConfirmedUser(identity);
  try {
    await signIn(page, identity, "/discoveries/open-gallery");
    await page.getByRole("button", { name: "Save place", exact: true }).click();
    await expect(page.getByText("Saved to your places.")).toBeVisible();
    await page.getByRole("link", { name: "Saved places", exact: true }).click();
    await expect(page).toHaveURL(/\/account\/saved$/);
    await page.getByRole("link", { name: "Open place", exact: false }).click();
    await expect(page).toHaveURL(/\/discoveries\/open-gallery$/);
    await page.getByRole("button", { name: "Remove from saved" }).click();
    await expect(page.getByText("Removed from saved places.")).toBeVisible();
    await page.goBack();
    await expect(page.locator("[data-saved-empty]")).toBeVisible();
    const reads: number[] = [];
    for (let index = 0; index < 20; index++) {
      const response = await page.request.get("/explore");
      expect(response.status()).toBe(200);
      // next dev overrides cache headers; the production suite asserts private/no-store.
      expect(response.headers()["cache-control"]).toContain("no-cache");
      const html = await response.text();
      const match = html.match(/data-saved-read-ms="([\d.]+)"/);
      expect(match).not.toBeNull();
      reads.push(Number(match![1]));
    }
    reads.sort((a, b) => a - b);
    writeFileSync(
      path.resolve(evidenceRoot, "saved-read-performance.json"),
      JSON.stringify(
        {
          samples: reads.length,
          medianMs: (reads[9] + reads[10]) / 2,
          p95Ms: reads[18],
          readingsMs: reads,
          note: "Final-set batched saved-state server query; excludes ranking and browser round trip. Re-entry/focus reconciliation makes one additional batch read.",
        },
        null,
        2,
      ),
    );
  } finally {
    await page.goto("about:blank");
    await deleteUserByEmail(identity.email);
  }
});
