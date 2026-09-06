import { mkdirSync } from "node:fs";
import path from "node:path";

import { expect, test, type Browser, type Page } from "@playwright/test";
import { RANK_VERSION } from "../../../src/features/recommendations/rank-config";

import {
  admin,
  createConfirmedUser,
  deleteUserByEmail,
  makeIdentity,
  type LocalTestIdentity,
} from "../stage6/local-auth";

const evidenceDirectory = path.resolve(
  process.env.STAGE9_REGRESSION
    ? path.join(
        process.env.STAGE9_EVIDENCE_ROOT ?? "artifacts/stage-9",
        "regressions/stage-8",
      )
    : "artifacts/stage-8/ranking",
);
mkdirSync(evidenceDirectory, { recursive: true });

async function signIn(page: Page, identity: LocalTestIdentity, returnTo = "/onboarding") {
  await page.goto(`/sign-in?returnTo=${encodeURIComponent(returnTo)}`);
  await page.getByLabel("Email").fill(identity.email);
  await page.getByLabel("Password", { exact: true }).fill(identity.password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect.poll(() => new URL(page.url()).pathname).toBe(returnTo);
}

async function completeTaste(page: Page, answerKey: "a" | "b") {
  const start = page.getByRole("button", { name: /^(Start|Resume)$/ });
  if (await start.isVisible()) await start.click();
  await expect(page.locator("[data-question-id]")).toBeVisible();
  while (!(await page.locator('[data-onboarding-view="result"]').isVisible())) {
    const question = page.locator("[data-question-id]");
    const currentId = await question.getAttribute("data-question-id");
    await question.locator(`[data-answer="${answerKey}"]`).click();
    await expect
      .poll(() =>
        page.evaluate(() => {
          // Read one DOM snapshot: the last question can unmount between locator calls.
          if (document.querySelector('[data-onboarding-view="result"]')) return "result";
          return document
            .querySelector("[data-question-id]")
            ?.getAttribute("data-question-id");
        }),
      )
      .not.toBe(currentId);
  }
}

async function waitForExplore(page: Page) {
  await expect(page.locator(".explore-experience")).toBeVisible();
  await expect(page.locator(".explore-experience")).toHaveAttribute(
    "data-rank-version",
    RANK_VERSION,
  );
  await expect(page.locator(".explore-experience")).toHaveAttribute(
    "data-ranking-source",
    "postgis",
  );
  await expect(page.locator('[data-map-status="ready"]')).toBeVisible({
    timeout: 30_000,
  });
}

async function rankedIds(page: Page): Promise<string[]> {
  return page
    .locator(".mobile-discovery-rail__card")
    .evaluateAll((cards) =>
      cards.map((card) => card.getAttribute("data-discovery-id") ?? ""),
    );
}

async function buildProfile(
  browser: Browser,
  prefix: string,
  answerKey: "a" | "b",
): Promise<{ identity: LocalTestIdentity; page: Page; ids: string[] }> {
  const identity = makeIdentity(prefix);
  await createConfirmedUser(identity);
  const context = await browser.newContext({ viewport: { width: 1365, height: 900 } });
  const page = await context.newPage();
  await signIn(page, identity);
  await completeTaste(page, answerKey);
  await page.goto("/explore");
  await waitForExplore(page);
  await expect(page.locator(".explore-experience")).toHaveAttribute(
    "data-personalization",
    "personalized",
  );
  return { identity, page, ids: await rankedIds(page) };
}

async function cleanupProfile(identity: LocalTestIdentity, page: Page) {
  const context = page.context();
  await page.goto("about:blank");
  await context.close();
  await deleteUserByEmail(identity.email);
}

test("Flow A — anonymous Explore receives deterministic cold-start PostGIS recommendations", async ({
  page,
}) => {
  await page.goto("/explore");
  await waitForExplore(page);
  await expect(page.locator(".explore-experience")).toHaveAttribute(
    "data-personalization",
    "anonymous",
  );
  const first = await rankedIds(page);
  await page.reload();
  await waitForExplore(page);
  expect(await rankedIds(page)).toEqual(first);
});

test("ranking inspector captures five deterministic profile comparisons", async ({
  page,
}) => {
  const profiles = [
    ["cold-start", "01-inspector-cold-start.png"],
    ["quiet-architecture", "02-inspector-quiet-architecture.png"],
    ["experimental-art", "03-inspector-experimental-art.png"],
    ["outdoor-active", "04-inspector-outdoor-active.png"],
    ["social-food", "05-inspector-social-food.png"],
  ] as const;
  for (const [profile, fileName] of profiles) {
    await page.goto(`/design-review/ranking?profile=${profile}`);
    await expect(
      page.getByRole("heading", { name: "Recommendation Engine V1" }),
    ).toBeVisible();
    await expect(page.locator(`[data-rank-version="${RANK_VERSION}"]`)).toBeVisible();
    await page.screenshot({
      path: path.join(evidenceDirectory, fileName),
      fullPage: false,
    });
  }
});

test("Flow B — an onboarded profile gets grounded reasons and canonical events", async ({
  browser,
}) => {
  const profile = await buildProfile(browser, "RankQuiet", "a");
  try {
    const map = profile.page.locator('[data-map-status="ready"]');
    await expect(map).toHaveAttribute("data-map-initializations", "1");
    await profile.page.locator(".beacon").first().click();
    await expect(profile.page.getByText("Why it fits")).toBeVisible();
    await expect(
      profile.page.locator(".discovery-detail__reason li").first(),
    ).toBeVisible();
    await profile.page.screenshot({
      path: path.join(evidenceDirectory, "06-authenticated-explore-profile-a.png"),
      fullPage: false,
    });
    await profile.page.setViewportSize({ width: 390, height: 844 });
    await profile.page.goto("/explore");
    await waitForExplore(profile.page);
    await profile.page.screenshot({
      path: path.join(evidenceDirectory, "09-mobile-personalized-explore.png"),
      fullPage: false,
    });
    const user = (await admin.auth.admin.listUsers({ perPage: 1000 })).data.users.find(
      (candidate) => candidate.email === profile.identity.email,
    );
    expect(user).toBeDefined();
    await expect
      .poll(async () => {
        const { count } = await admin
          .from("user_place_interactions")
          .select("id", { count: "exact", head: true })
          .eq("user_id", user!.id)
          .in("event_name", ["discovery_impression", "discovery_opened"])
          .eq("ranking_version", RANK_VERSION);
        return count ?? 0;
      })
      .toBeGreaterThan(0);
  } finally {
    await cleanupProfile(profile.identity, profile.page);
  }
});

test("Flow C — two persisted Stage 7 profiles produce meaningfully different worlds", async ({
  browser,
}) => {
  const quiet = await buildProfile(browser, "RankCompareA", "a");
  const experimental = await buildProfile(browser, "RankCompareB", "b");
  try {
    expect(quiet.ids.slice(0, 4)).not.toEqual(experimental.ids.slice(0, 4));
    await experimental.page.screenshot({
      path: path.join(evidenceDirectory, "07-authenticated-explore-profile-b.png"),
      fullPage: false,
    });
  } finally {
    await cleanupProfile(quiet.identity, quiet.page);
    await cleanupProfile(experimental.identity, experimental.page);
  }
});

test("Flow D — Lens reranking changes order on the same Mapbox instance", async ({
  browser,
}) => {
  const profile = await buildProfile(browser, "RankLens", "a");
  try {
    const initialIds = await rankedIds(profile.page);
    const map = profile.page.locator('[data-map-status="ready"]');
    await profile.page.getByRole("button", { name: "Strange" }).click();
    await expect(profile.page.locator(".explore-experience")).toHaveAttribute(
      "data-lens",
      "strange",
    );
    expect(await rankedIds(profile.page)).not.toEqual(initialIds);
    await expect(map).toHaveAttribute("data-map-initializations", "1");
    await expect(map.locator("canvas")).toHaveCount(1);
    await profile.page.screenshot({
      path: path.join(evidenceDirectory, "08-profile-lens-change.png"),
      fullPage: false,
    });
  } finally {
    await cleanupProfile(profile.identity, profile.page);
  }
});

test("Flow E — revising Stage 7 answers changes ranking deterministically", async ({
  browser,
}) => {
  const profile = await buildProfile(browser, "RankRevise", "a");
  try {
    const before = profile.ids;
    await profile.page.goto("/account/taste");
    await profile.page.getByRole("button", { name: "Revise choices" }).click();
    await completeTaste(profile.page, "b");
    await profile.page.goto("/explore");
    await waitForExplore(profile.page);
    const after = await rankedIds(profile.page);
    expect(after.slice(0, 4)).not.toEqual(before.slice(0, 4));
  } finally {
    await cleanupProfile(profile.identity, profile.page);
  }
});

test("Flow F — preference read failure falls back without blanking Explore", async ({
  browser,
}) => {
  const profile = await buildProfile(browser, "RankFallback", "a");
  try {
    await profile.page.goto("/explore?rankFailure=preferences");
    await waitForExplore(profile.page);
    await expect(profile.page.locator(".explore-experience")).toHaveAttribute(
      "data-personalization",
      "preference-fallback",
    );
    expect((await rankedIds(profile.page)).length).toBeGreaterThanOrEqual(5);
  } finally {
    await cleanupProfile(profile.identity, profile.page);
  }
});
