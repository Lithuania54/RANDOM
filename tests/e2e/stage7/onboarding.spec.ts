import { mkdirSync } from "node:fs";
import path from "node:path";

import { expect, test, type Page } from "@playwright/test";

import {
  admin,
  createConfirmedUser,
  deleteUserByEmail,
  makeIdentity,
  type LocalTestIdentity,
} from "../stage6/local-auth";

const evidenceDirectory = path.resolve(
  process.env.STAGE12_EVIDENCE_ROOT
    ? path.join(process.env.STAGE12_EVIDENCE_ROOT, "stage-7")
    : process.env.STAGE9_REGRESSION
      ? path.join(
          process.env.STAGE9_EVIDENCE_ROOT ?? "artifacts/stage-9",
          "regressions/stage-7",
        )
      : "artifacts/stage-7/onboarding",
);
mkdirSync(evidenceDirectory, { recursive: true });

async function signInToOnboarding(page: Page, identity: LocalTestIdentity) {
  await page.goto("/sign-in?returnTo=/onboarding");
  await page.getByLabel("Email").fill(identity.email);
  await page.getByLabel("Password", { exact: true }).fill(identity.password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect.poll(() => new URL(page.url()).pathname).toBe("/onboarding");
}

async function waitForQuestionImages(page: Page) {
  const images = page.locator('[data-onboarding-view="question"] img');
  if ((await images.count()) === 0) return;
  await expect
    .poll(() =>
      images.evaluateAll((elements) =>
        elements.every((element) => (element as HTMLImageElement).naturalWidth > 0),
      ),
    )
    .toBe(true);
}

async function leaveAuthenticatedPage(page: Page) {
  await page.waitForLoadState("networkidle");
  await page.goto("about:blank");
}

async function startOnboarding(page: Page) {
  await page.getByRole("button", { name: /^(Start|Resume)$/ }).click();
  await expect(page.locator('[data-onboarding-view="question"]')).toBeVisible();
  await waitForQuestionImages(page);
}

async function answerCurrentQuestion(page: Page, answerKey: "a" | "b") {
  const current = page.locator("[data-question-id]");
  const currentId = await current.getAttribute("data-question-id");
  await current.locator(`[data-answer="${answerKey}"]`).click();
  await expect
    .poll(async () => {
      if (await page.locator('[data-onboarding-view="result"]').isVisible())
        return "result";
      return page.locator("[data-question-id]").getAttribute("data-question-id");
    })
    .not.toBe(currentId);
}

async function completeRemaining(page: Page, answerKey: "a" | "b") {
  while (!(await page.locator('[data-onboarding-view="result"]').isVisible())) {
    await answerCurrentQuestion(page, answerKey);
  }
}

test("Flow A — a new authenticated user completes calibration and keeps the result", async ({
  page,
}) => {
  const identity = makeIdentity("TasteComplete");
  await createConfirmedUser(identity);

  try {
    await signInToOnboarding(page, identity);
    await expect(page.getByRole("heading", { name: "Make Vilnius yours." })).toBeVisible();
    await page.screenshot({
      path: path.join(evidenceDirectory, "01-desktop-intro.png"),
      fullPage: false,
    });

    await startOnboarding(page);
    await expect(
      page.locator('[data-question-id="side-street-or-landmark"]'),
    ).toBeVisible();
    await page.screenshot({
      path: path.join(evidenceDirectory, "02-desktop-visual-tradeoff.png"),
      fullPage: false,
    });

    await answerCurrentQuestion(page, "a");
    await completeRemaining(page, "a");
    await expect(page.getByText("Your current Explorer identity")).toBeVisible();
    await page.screenshot({
      path: path.join(evidenceDirectory, "04-desktop-explorer-identity.png"),
      fullPage: false,
    });

    await page.getByRole("link", { name: "Continue to Explore" }).click();
    await expect(page).toHaveURL(/\/explore$/);
    await page.reload();
    await expect(page.locator(".explore-experience")).toBeVisible();
    await page.goto("/onboarding");
    await expect(page.locator('[data-onboarding-view="result"]')).toBeVisible();

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/account/taste");
    await expect(page.locator('[data-onboarding-view="result"]')).toBeVisible();
    await page.screenshot({
      path: path.join(evidenceDirectory, "07-mobile-result.png"),
      fullPage: false,
    });
  } finally {
    await leaveAuthenticatedPage(page);
    await deleteUserByEmail(identity.email);
  }
});

test("Flow B — progress resumes at the first unanswered comparison", async ({ page }) => {
  const identity = makeIdentity("TasteResume");
  await createConfirmedUser(identity);

  try {
    await page.setViewportSize({ width: 390, height: 844 });
    await signInToOnboarding(page, identity);
    await page.screenshot({
      path: path.join(evidenceDirectory, "05-mobile-intro.png"),
      fullPage: false,
    });
    await startOnboarding(page);
    await page.screenshot({
      path: path.join(evidenceDirectory, "06-mobile-comparison.png"),
      fullPage: false,
    });

    await page
      .locator('[data-question-id="side-street-or-landmark"] [data-answer="a"]')
      .press("Enter");
    await expect(page.locator('[data-question-id="garden-or-market"]')).toBeVisible();
    await answerCurrentQuestion(page, "b");
    await answerCurrentQuestion(page, "a");
    await expect(page.locator('[data-question-id="curated-or-unfolding"]')).toBeVisible();
    await page.getByRole("button", { name: "Leave" }).click();
    await expect(page).toHaveURL(/\/explore$/);

    await page.goto("/onboarding");
    await expect(page.locator('[data-question-id="curated-or-unfolding"]')).toBeVisible();
    await expect(page.getByLabel("Question 4 of 10")).toBeVisible();
    await page.screenshot({
      path: path.join(evidenceDirectory, "08-resume-state.png"),
      fullPage: false,
    });
    await page.setViewportSize({ width: 320, height: 844 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth === document.documentElement.clientWidth,
      ),
    ).toBe(true);
  } finally {
    await leaveAuthenticatedPage(page);
    await deleteUserByEmail(identity.email);
  }
});

test("Flow C — question and whole-flow skips preserve unknown evidence without trapping", async ({
  page,
}) => {
  const identity = makeIdentity("TasteSkip");
  const user = await createConfirmedUser(identity);

  try {
    await signInToOnboarding(page, identity);
    await startOnboarding(page);
    await page.getByRole("button", { name: "Skip this question" }).click();
    await expect(page.locator('[data-question-id="garden-or-market"]')).toBeVisible();
    await page.getByRole("button", { name: "Finish later" }).click();
    await expect(page).toHaveURL(/\/explore$/);

    await page.goto("/account/taste");
    await expect(page.getByRole("button", { name: "Resume" })).toBeVisible();
    await expect(page.getByText("1 choices are already saved.")).toBeVisible();

    const { data: preferences, error } = await admin
      .from("user_preferences")
      .select("trait_id")
      .eq("user_id", user.id)
      .eq("source", "onboarding");
    expect(error).toBeNull();
    expect(preferences).toHaveLength(0);
  } finally {
    await leaveAuthenticatedPage(page);
    await deleteUserByEmail(identity.email);
  }
});

test("Flow D — account revision deterministically replaces preferences without duplicates", async ({
  page,
}) => {
  const identity = makeIdentity("TasteRevise");
  const user = await createConfirmedUser(identity);

  try {
    await signInToOnboarding(page, identity);
    await startOnboarding(page);
    await completeRemaining(page, "a");
    const initialIdentity = await page
      .locator('[data-onboarding-view="result"] h1')
      .innerText();

    const { data: beforePreferences, error: beforeError } = await admin
      .from("user_preferences")
      .select("trait_id")
      .eq("user_id", user.id)
      .eq("source", "onboarding");
    expect(beforeError).toBeNull();

    await page.goto("/account/taste");
    await page.getByRole("button", { name: "Revise choices" }).click();
    await expect(
      page.locator('[data-question-id="side-street-or-landmark"]'),
    ).toBeVisible();
    await page.screenshot({
      path: path.join(evidenceDirectory, "09-account-taste-revision.png"),
      fullPage: false,
    });
    await completeRemaining(page, "b");

    const revisedIdentity = await page
      .locator('[data-onboarding-view="result"] h1')
      .innerText();
    expect(revisedIdentity).not.toBe(initialIdentity);
    const { data: afterPreferences, error: afterError } = await admin
      .from("user_preferences")
      .select("trait_id")
      .eq("user_id", user.id)
      .eq("source", "onboarding");
    expect(afterError).toBeNull();
    expect(new Set(afterPreferences?.map((preference) => preference.trait_id)).size).toBe(
      afterPreferences?.length,
    );
    expect(afterPreferences?.length).toBeGreaterThan(0);
    expect(afterPreferences?.length).not.toBe((beforePreferences?.length ?? 0) * 2);

    await page.getByRole("button", { name: "Reset calibration" }).click();
    await expect(page.getByText("Reset this calibration?")).toBeVisible();
    await page.getByRole("button", { name: "Keep profile" }).click();
    await expect(page.locator('[data-onboarding-view="result"]')).toBeVisible();
    await page.getByRole("button", { name: "Reset calibration" }).click();
    await page.getByRole("button", { name: "Yes, reset" }).click();
    await expect(page.getByRole("button", { name: "Start" })).toBeVisible();
  } finally {
    await leaveAuthenticatedPage(page);
    await deleteUserByEmail(identity.email);
  }
});

test("Flow E — anonymous Explore stays usable and review captures selected/reduced states", async ({
  page,
}) => {
  await page.goto("/explore");
  await expect(page.locator(".explore-experience")).toBeVisible();
  await expect(page.getByRole("link", { name: "Sign in" })).toBeVisible();
  await page.getByRole("button", { name: "Quiet" }).click();
  await expect(page.locator(".explore-experience")).toHaveAttribute("data-lens", "quiet");

  await page.goto("/design-review/onboarding");
  const selectedSpecimen = page.locator("article").filter({ hasText: "Selected option" });
  await expect(selectedSpecimen.locator('[data-selected="true"]')).toBeVisible();
  await expect
    .poll(() =>
      selectedSpecimen
        .locator("img")
        .evaluateAll((elements) =>
          elements.every((element) => (element as HTMLImageElement).naturalWidth > 0),
        ),
    )
    .toBe(true);
  await selectedSpecimen.screenshot({
    path: path.join(evidenceDirectory, "03-desktop-selected-choice.png"),
  });

  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  expect(
    await page.evaluate(
      () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    ),
  ).toBe(true);
  const transitionDuration = await page
    .locator('[data-question-id="side-street-or-landmark"] [data-answer="a"]')
    .first()
    .evaluate((element) => getComputedStyle(element).transitionDuration);
  expect(["0s", "0.001s"]).toContain(transitionDuration);
});
