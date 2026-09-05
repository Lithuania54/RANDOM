import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";
import { createConfirmedUser, deleteUserByEmail, makeIdentity } from "../stage6/local-auth";

const evidenceRoot = process.env.STAGE9_EVIDENCE_ROOT ?? "artifacts/stage-9";

test("production routes, private saves and standalone/mobile fallback", async ({
  page,
}) => {
  const identity = makeIdentity("SaveProduction");
  await createConfirmedUser(identity);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const routes: { route: string; status: number }[] = [];
  try {
    for (const [route, expected] of [
      ["/explore", 200],
      ["/discoveries/open-gallery", 200],
      ["/discoveries/uzupis-art-incubator", 200],
      ["/discoveries/not-a-canonical-place", 404],
      ["/design-review/saved-places", 404],
      ["/design-review/ranking", 404],
    ] as const) {
      const response = await page.request.get(route);
      routes.push({ route, status: response.status() });
      expect(response.status()).toBe(expected);
    }
    await page.goto("/account/saved");
    await expect(page).toHaveURL(/\/sign-in\?returnTo=/);
    await page.getByLabel("Email").fill(identity.email);
    await page.getByLabel("Password", { exact: true }).fill(identity.password);
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(page.locator("[data-saved-empty]")).toBeVisible();
    await page.goto("/explore?selected=open-gallery");
    const map = page.locator('[data-map-status="ready"]');
    await expect(map).toBeVisible({ timeout: 30_000 });
    await page.getByRole("button", { name: "Save place", exact: true }).press("Enter");
    await expect(page.getByText("Saved to your places.")).toBeVisible();
    await page.getByRole("link", { name: "Open place page" }).click();
    await expect(page).toHaveURL(/\/discoveries\/open-gallery$/);
    await page.goBack();
    await expect(map).toHaveAttribute("data-map-initializations", "1");
    await expect(page.getByRole("button", { name: "Remove from saved" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await page.goto("/account/saved");
    await expect(page.locator('[data-saved-place="open-gallery"]')).toBeVisible();
    await page.goto("/discoveries/open-gallery");
    await expect(page.locator(".mapboxgl-map")).toHaveCount(0);
    await expect(page.getByText("Why it fits")).toHaveCount(0);
    await page.getByRole("button", { name: "Remove from saved" }).click();
    await expect(page.getByText("Removed from saved places.")).toBeVisible();
    await page.reload();
    await expect(
      page.getByRole("button", { name: "Save place", exact: true }),
    ).toHaveAttribute("aria-pressed", "false");
    const directory = path.resolve(evidenceRoot, "screenshots");
    mkdirSync(directory, { recursive: true });
    await page.setViewportSize({ width: 320, height: 720 });
    await page.evaluate(() => document.fonts.ready);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(320);
    await page
      .getByRole("button", { name: "Save place", exact: true })
      .scrollIntoViewIfNeeded();
    await page.screenshot({
      path: path.join(directory, "17-production-mobile-fallback.png"),
      fullPage: true,
      caret: "initial",
    });
    const response = await page.request.get("/account/saved");
    expect(response.headers()["cache-control"]).toContain("private");
    expect(response.headers()["cache-control"]).toContain("no-store");
    const reads: number[] = [];
    const requests: number[] = [];
    for (let index = 0; index < 20; index++) {
      const started = performance.now();
      const rankedResponse = await page.request.get("/explore");
      expect(rankedResponse.status()).toBe(200);
      expect(rankedResponse.headers()["cache-control"]).toContain("private");
      expect(rankedResponse.headers()["cache-control"]).toContain("no-store");
      const match = (await rankedResponse.text()).match(/data-saved-read-ms="([\d.]+)"/);
      requests.push(Number((performance.now() - started).toFixed(2)));
      expect(match).not.toBeNull();
      reads.push(Number(match![1]));
    }
    reads.sort((a, b) => a - b);
    requests.sort((a, b) => a - b);
    writeFileSync(
      path.resolve(evidenceRoot, "saved-read-performance-production.json"),
      JSON.stringify(
        {
          samples: reads.length,
          medianMs: (reads[9] + reads[10]) / 2,
          p95Ms: reads[18],
          readingsMs: reads,
          fullExploreHttpMedianMs: (requests[9] + requests[10]) / 2,
          fullExploreHttpP95Ms: requests[18],
          fullExploreHttpReadingsMs: requests,
          note: "Local production build; final-set saved-state server query only, excluding ranking, auth and network round trip. Re-entry/focus reconciliation adds one separate batch read.",
        },
        null,
        2,
      ),
    );
    expect(errors).toEqual([]);
    writeFileSync(
      path.resolve(evidenceRoot, "production-routes.json"),
      JSON.stringify(
        {
          routes,
          privateAccount: true,
          persistentSaveUnsave: true,
          oneMapAcrossDetailBack: true,
          directDetailMapCount: 0,
          mobileWidth: 320,
          pageErrors: errors,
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
