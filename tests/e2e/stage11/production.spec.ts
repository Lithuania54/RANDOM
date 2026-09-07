import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

import { expect, test } from "@playwright/test";

import { createConfirmedUser, deleteUserByEmail, makeIdentity } from "../stage6/local-auth";

test("production Stage 11 routes preserve public, private, and review boundaries", async ({
  page,
}) => {
  const identity = makeIdentity("Stage11Production");
  await createConfirmedUser(identity);
  const checks: { route: string; status: number }[] = [];
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  try {
    for (const [route, expected] of [
      ["/explore", 200],
      ["/collections/four-versions-of-vilnius-collection", 200],
      ["/routes/four-versions-of-vilnius", 200],
      ["/events/swedbank-vilnius-marathon-2026", 200],
      ["/design-review/collections", 404],
      ["/design-review/routes", 404],
      ["/design-review/events", 404],
    ] as const) {
      const response = await page.request.get(route);
      checks.push({ route, status: response.status() });
      expect(response.status()).toBe(expected);
    }

    await page.goto("/account/collections");
    await expect(page).toHaveURL(/\/sign-in\?returnTo=/);
    await page.getByLabel("Email").fill(identity.email);
    await page.getByLabel("Password", { exact: true }).fill(identity.password);
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(
      page.getByRole("heading", { name: "Collections", exact: true }),
    ).toBeVisible();
    const privateResponse = await page.request.get("/account/collections");
    expect(privateResponse.status()).toBe(200);
    expect(privateResponse.headers()["cache-control"]).toContain("private");
    expect(privateResponse.headers()["cache-control"]).toContain("no-store");

    await page.goto("/routes/four-versions-of-vilnius");
    await expect(
      page.getByText(/not directions, navigation, or an optimized route/i),
    ).toBeVisible();
    await expect(page.locator("canvas")).toHaveCount(1);
    await page.goto("/events/swedbank-vilnius-marathon-2026");
    await expect(page.getByText("Europe/Vilnius")).toBeVisible();
    await expect(page.getByRole("link", { name: /Event source/ })).toBeVisible();
    expect(errors).toEqual([]);

    const directory = path.resolve("artifacts/stage-11");
    mkdirSync(directory, { recursive: true });
    writeFileSync(
      path.join(directory, "production-routes.json"),
      `${JSON.stringify(
        {
          checks,
          privateAccountCacheControl: privateResponse.headers()["cache-control"],
          publicRouteMapCount: 1,
          reviewRoutesHidden: true,
          pageErrors: errors,
        },
        null,
        2,
      )}\n`,
    );
  } finally {
    await page.goto("about:blank");
    await deleteUserByEmail(identity.email);
  }
});
