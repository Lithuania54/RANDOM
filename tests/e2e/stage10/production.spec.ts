import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

import { expect, test } from "@playwright/test";

import { createConfirmedUser, deleteUserByEmail, makeIdentity } from "../stage6/local-auth";

test("production community routes preserve public, member and moderator boundaries", async ({
  page,
}) => {
  const identity = makeIdentity("CommunityProduction");
  await createConfirmedUser(identity);
  const routes: { route: string; status: number }[] = [];
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));

  try {
    for (const [route, expected] of [
      ["/explore", 200],
      ["/discoveries/open-gallery", 200],
      ["/design-review/community", 404],
    ] as const) {
      const response = await page.request.get(route);
      routes.push({ route, status: response.status() });
      expect(response.status()).toBe(expected);
    }

    await page.goto("/contribute/new");
    await expect(page).toHaveURL(/\/sign-in\?returnTo=/);
    await page.getByLabel("Email").fill(identity.email);
    await page.getByLabel("Password", { exact: true }).fill(identity.password);
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(
      page.getByRole("heading", { name: "Suggest a Vilnius place" }),
    ).toBeVisible();

    const contribution = await page.request.get("/contribute");
    expect(contribution.status()).toBe(200);
    expect(contribution.headers()["cache-control"]).toContain("private");
    expect(contribution.headers()["cache-control"]).toContain("no-store");

    const moderator = await page.request.get("/moderate");
    routes.push({ route: "/moderate (member)", status: moderator.status() });
    expect(moderator.status()).toBe(404);

    const invalidReport = await page.request.get(
      "/contribute/report?kind=place&id=not-a-uuid",
    );
    routes.push({
      route: "/contribute/report (invalid target)",
      status: invalidReport.status(),
    });
    expect(invalidReport.status()).toBe(404);

    await page.goto("/discoveries/open-gallery");
    await expect(
      page.getByRole("heading", { name: "Experiences, not editorial verification" }),
    ).toBeVisible();
    await expect(page.getByText("No published community experiences yet.")).toBeVisible();
    await expect(page.locator(".mapboxgl-map")).toHaveCount(0);
    expect(errors).toEqual([]);

    const directory = path.resolve("artifacts/stage-10");
    mkdirSync(directory, { recursive: true });
    writeFileSync(
      path.join(directory, "production-routes.json"),
      `${JSON.stringify(
        {
          routes,
          authenticatedContribution: true,
          normalUserModeratorDenied: true,
          invalidReportDenied: true,
          standaloneDetailMapCount: 0,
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
