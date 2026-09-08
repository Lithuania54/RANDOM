import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

import { expect, test, type Page } from "@playwright/test";

import {
  createConfirmedUser,
  deleteUserByEmail,
  makeIdentity,
  waitForMailLink,
} from "./local-auth";

const evidenceDirectory = path.resolve(
  process.env.STAGE9_REGRESSION
    ? path.join(
        process.env.STAGE9_EVIDENCE_ROOT ?? "artifacts/stage-9",
        "regressions/stage-6",
      )
    : "artifacts/stage-6/authentication",
);
mkdirSync(evidenceDirectory, { recursive: true });

async function signIn(page: Page, email: string, password: string) {
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
}

test("Flow A — anonymous Explore remains fully available", async ({ page }) => {
  await page.goto("/explore");
  await expect(page.locator(".explore-experience")).toBeVisible();
  // Cold local Chrome/SwiftShader initialization can exceed the generic 12s
  // assertion timeout. This is a functional readiness check, not a speed budget.
  const map = page.locator('[data-map-status="ready"]');
  await expect(map).toBeVisible({ timeout: 30_000 });
  if (process.env.STAGE9_REGRESSION) {
    writeFileSync(
      path.join(evidenceDirectory, "cold-map-readiness.json"),
      JSON.stringify(
        {
          initializationMs: Number(await map.getAttribute("data-map-ready-ms")),
          initializations: Number(await map.getAttribute("data-map-initializations")),
          environment:
            "Local next dev, Chrome with SwiftShader; no physical-device performance claim",
        },
        null,
        2,
      ),
    );
  }
  await expect(page.getByRole("link", { name: "Sign in" })).toBeVisible();

  await page.getByRole("button", { name: "Quiet" }).click();
  await expect(page.locator(".explore-experience")).toHaveAttribute("data-lens", "quiet");
});

test("Flow B — sign-in, server state, refresh, multi-tab sign-out, and invalid credentials", async ({
  page,
  context,
}) => {
  const identity = makeIdentity("Session");
  await createConfirmedUser(identity);

  try {
    await page.goto("/sign-in");
    await signIn(page, identity.email, `${identity.password}-wrong`);
    await expect(page.locator('p[role="alert"]')).toHaveText(
      "Email or password was not accepted.",
    );

    await signIn(page, identity.email, identity.password);
    await expect(page).toHaveURL(/\/explore$/);
    await expect(
      page.getByRole("link", { name: `Open account for ${identity.displayName}` }),
    ).toBeVisible();
    await expect(page.locator('[data-map-status="ready"]')).toBeVisible();
    await page.screenshot({
      path: path.join(evidenceDirectory, "authenticated-explore.png"),
      fullPage: true,
      caret: "initial",
    });

    await page
      .getByRole("link", { name: `Open account for ${identity.displayName}` })
      .click();
    await expect(page.locator('[data-auth-state="authenticated"]')).toContainText(
      identity.displayName,
    );
    await page.reload();
    await expect(page).toHaveURL(/\/account$/);
    await expect(page.locator('[data-auth-state="authenticated"]')).toContainText(
      identity.email,
    );
    await page.screenshot({
      path: path.join(evidenceDirectory, "account-state.png"),
      fullPage: true,
      caret: "initial",
    });

    const secondTab = await context.newPage();
    await secondTab.goto("/account");
    await expect(secondTab.locator('[data-auth-state="authenticated"]')).toBeVisible();

    await page.getByRole("button", { name: "Sign out" }).click();
    await expect(page).toHaveURL(/\/explore$/);
    await expect(page.getByRole("link", { name: "Sign in" })).toBeVisible();

    await secondTab.goto("/account");
    await expect(secondTab).toHaveURL(/\/sign-in\?returnTo=%2Faccount$/);
    await expect(secondTab.getByRole("button", { name: "Sign in" })).toBeVisible();
    await secondTab.close();
  } finally {
    await deleteUserByEmail(identity.email);
  }
});

test("Flow C — protected contribution returns to an authorized server route", async ({
  page,
}) => {
  const identity = makeIdentity("Protected");
  await createConfirmedUser(identity);

  try {
    await page.goto("/contribute");
    await expect(page).toHaveURL(/\/sign-in\?returnTo=%2Fcontribute$/);
    await signIn(page, identity.email, identity.password);
    await expect(page).toHaveURL(/\/contribute$/);
    await expect(page.locator('[data-protected-access="granted"]')).toContainText(
      identity.displayName,
    );
  } finally {
    await deleteUserByEmail(identity.email);
  }
});

test("signup confirmation creates a server-visible profile through local email", async ({
  page,
}) => {
  const identity = makeIdentity("Confirmed");

  try {
    await page.goto("/sign-up");
    await page.getByLabel("Display name").fill(identity.displayName);
    await page.getByLabel("Email").fill(identity.email);
    await page.locator('input[name="password"]').fill(identity.password);
    await page.getByLabel("Confirm password").fill(identity.password);
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page.getByRole("status")).toContainText(
      "Check your email for the confirmation link.",
    );

    const confirmation = await waitForMailLink(identity.email, "signup");
    expect(confirmation.subject.toLowerCase()).toContain("confirm");
    await page.goto(confirmation.link);
    await expect(page).toHaveURL(/\/explore$/);
    await expect(
      page.getByRole("link", { name: `Open account for ${identity.displayName}` }),
    ).toBeVisible();
    await expect(page.locator('[data-map-status="ready"]')).toBeVisible();
    await page.goto("/account");
    await expect(page.locator('[data-auth-state="authenticated"]')).toContainText(
      identity.displayName,
    );
  } finally {
    await deleteUserByEmail(identity.email);
  }
});

test("Flow D — local recovery email exchanges its code and updates the password", async ({
  page,
}) => {
  const identity = makeIdentity("Recovery");
  const newPassword = `Reset-${Date.now()}-Vilnius8`;
  await createConfirmedUser(identity);

  try {
    await page.goto("/forgot-password");
    await page.getByLabel("Email").fill(identity.email);
    await page.getByRole("button", { name: "Send recovery link" }).click();
    await expect(page.getByRole("status")).toContainText(
      "If the account exists, a recovery link",
    );

    const recovery = await waitForMailLink(identity.email, "recovery");
    expect(recovery.subject.toLowerCase()).toContain("reset");
    await page.goto(recovery.link);
    await expect(page).toHaveURL(/\/reset-password$/);
    await page.locator('input[name="password"]').fill(newPassword);
    await page.getByLabel("Confirm new password").fill(newPassword);
    await page.getByRole("button", { name: "Update password" }).click();
    await expect(page).toHaveURL(/\/reset-password\?updated=1$/);
    await expect(page.getByRole("status")).toContainText("Password updated.");
    expect(
      (await page.context().cookies()).some(
        (cookie) => cookie.name === "near-elsewhere-recovery",
      ),
    ).toBe(false);

    await page.goto("/account");
    await expect(page.locator('[data-auth-state="authenticated"]')).toBeVisible();
    await page.getByRole("button", { name: "Sign out" }).click();
    await expect(page).toHaveURL(/\/explore$/);
    await page.goto("/sign-in");
    await signIn(page, identity.email, newPassword);
    await expect(page).toHaveURL(/\/explore$/);

    writeFileSync(
      path.join(evidenceDirectory, "local-email-evidence.json"),
      `${JSON.stringify(
        {
          confirmation: {
            callbackRoute: "/auth/callback",
            generated: true,
            verifiedBy: "signup confirmation E2E",
          },
          recovery: {
            callbackRoute: "/auth/recovery",
            generated: true,
            passwordUpdatedAndReused: true,
          },
          tokensCaptured: false,
        },
        null,
        2,
      )}\n`,
      "utf8",
    );
  } finally {
    await deleteUserByEmail(identity.email);
  }
});

test("captures desktop and mobile auth states without token-bearing URLs", async ({
  page,
}) => {
  await page.goto("/sign-in");
  await page.screenshot({
    path: path.join(evidenceDirectory, "desktop-sign-in.png"),
    fullPage: true,
    caret: "initial",
  });

  await page.goto("/sign-up");
  await page.screenshot({
    path: path.join(evidenceDirectory, "desktop-sign-up.png"),
    fullPage: true,
    caret: "initial",
  });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/sign-in");
  await page.getByLabel("Email").focus();
  await page.screenshot({
    path: path.join(evidenceDirectory, "mobile-sign-in.png"),
    fullPage: true,
    caret: "initial",
  });

  await page.setViewportSize({ width: 1365, height: 900 });
  await page.goto("/auth/error?kind=expired-link");
  await expect(page.getByRole("heading", { name: "That link has expired." })).toBeVisible();
  await page.screenshot({
    path: path.join(evidenceDirectory, "expired-link-state.png"),
    fullPage: true,
    caret: "initial",
  });
});
