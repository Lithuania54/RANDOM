import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import path from "node:path";

import { createClient } from "@supabase/supabase-js";
import {
  expect,
  test,
  type Browser,
  type BrowserContext,
  type Page,
} from "@playwright/test";

import type { Database, Json } from "../../../src/lib/supabase/database.types";
import {
  admin,
  createConfirmedUser,
  makeIdentity,
  type LocalTestIdentity,
} from "../stage6/local-auth";

const baseURL = "http://localhost:3000";
const evidence = path.resolve(
  process.env.STAGE12_EVIDENCE_ROOT
    ? path.join(process.env.STAGE12_EVIDENCE_ROOT, "stage-11")
    : "artifacts/stage-11/screenshots",
);
mkdirSync(evidence, { recursive: true });

async function signedInPage(
  browser: Browser,
  identity: LocalTestIdentity,
  returnTo: string,
  viewport = { width: 1365, height: 900 },
) {
  const context = await browser.newContext({ baseURL, viewport });
  const page = await context.newPage();
  await page.goto(`/sign-in?returnTo=${encodeURIComponent(returnTo)}`);
  await page.getByLabel("Email").fill(identity.email);
  await page.getByLabel("Password", { exact: true }).fill(identity.password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect.poll(() => new URL(page.url()).pathname).toBe(returnTo);
  return { context, page };
}

function callerClient() {
  const apiUrl = process.env.SUPABASE_URL;
  const publishableKey = process.env.SUPABASE_PUBLISHABLE_KEY;
  assert(apiUrl && publishableKey);
  return createClient<Database>(apiUrl, publishableKey, {
    auth: { autoRefreshToken: false, detectSessionInUrl: false, persistSession: false },
  });
}

async function capture(page: Page, name: string) {
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({
    path: path.join(evidence, `${name}.png`),
    fullPage: true,
    caret: "initial",
  });
}

async function cleanup(
  collectionIds: string[],
  routeIds: string[],
  eventIds: string[],
  userIds: string[],
) {
  if (eventIds.length)
    assert.ifError((await admin.from("events").delete().in("id", eventIds)).error);
  if (routeIds.length)
    assert.ifError((await admin.from("routes").delete().in("id", routeIds)).error);
  if (collectionIds.length)
    assert.ifError(
      (await admin.from("collections").delete().in("id", collectionIds)).error,
    );
  for (const userId of userIds)
    assert.ifError((await admin.auth.admin.deleteUser(userId)).error);
}

test("Flows A, B, and F — collection management persists order and privacy", async ({
  browser,
}) => {
  const ownerIdentity = makeIdentity("Stage11CollectionOwner");
  const otherIdentity = makeIdentity("Stage11CollectionOther");
  const [owner, other] = await Promise.all([
    createConfirmedUser(ownerIdentity),
    createConfirmedUser(otherIdentity),
  ]);
  const contexts: BrowserContext[] = [];
  const collectionIds: string[] = [];
  const errors: string[] = [];
  try {
    const ownerSession = await signedInPage(browser, ownerIdentity, "/account/collections");
    contexts.push(ownerSession.context);
    ownerSession.page.on("pageerror", (error) => errors.push(error.message));
    await expect(
      ownerSession.page.getByRole("heading", { name: "Collections", exact: true }),
    ).toBeVisible();
    await ownerSession.page.getByLabel("Title").fill("A browser-tested Vilnius sequence");
    await ownerSession.page
      .getByLabel("Description")
      .fill("Three verified places in an intentionally authored order.");
    await ownerSession.page.getByLabel("Cover treatment").selectOption("atlas");
    await ownerSession.page.getByLabel("Visibility").selectOption("private");
    await ownerSession.page.getByRole("button", { name: "Create collection" }).click();
    await expect(ownerSession.page.locator("[data-collection-manager]")).toBeVisible();
    const collectionId = await ownerSession.page
      .locator("[data-collection-manager]")
      .getAttribute("data-collection-manager");
    assert(collectionId);
    collectionIds.push(collectionId);

    for (let expectedRevision = 2; expectedRevision <= 4; expectedRevision += 1) {
      const select = ownerSession.page.locator('select[name="placeId"]');
      const values = await select
        .locator("option")
        .evaluateAll((options) =>
          options.map((option) => (option as HTMLOptionElement).value),
        );
      const value = values[1];
      assert(value, `A selectable place is required for revision ${expectedRevision}.`);
      await select.selectOption(value);
      await ownerSession.page
        .getByLabel("Optional note")
        .fill(expectedRevision === 2 ? "Keep the opening quiet." : "");
      await ownerSession.page.getByRole("button", { name: "Add place" }).click();
      await expect(
        ownerSession.page.getByText(`Private management · revision ${expectedRevision}`),
      ).toBeVisible();
    }

    const orderBefore = await ownerSession.page.locator("ol li h3").allTextContents();
    assert.equal(orderBefore.length, 3);
    await ownerSession.page
      .locator("ol li")
      .nth(0)
      .getByRole("button", { name: "Move down" })
      .click();
    await expect(
      ownerSession.page.getByText("Private management · revision 5"),
    ).toBeVisible();
    const expectedOrder = [orderBefore[1], orderBefore[0], orderBefore[2]];
    await ownerSession.page.reload();
    expect(await ownerSession.page.locator("ol li h3").allTextContents()).toEqual(
      expectedOrder,
    );
    await capture(ownerSession.page, "01-private-collection-reordered-desktop");

    const { data: stored, error: storedError } = await admin
      .from("collections")
      .select("slug")
      .eq("id", collectionId)
      .single();
    assert.ifError(storedError);
    const publicPath = `/collections/${stored.slug}`;
    const anonymousContext = await browser.newContext({ baseURL });
    contexts.push(anonymousContext);
    const anonymousPage = await anonymousContext.newPage();
    expect((await anonymousPage.request.get(publicPath)).status()).toBe(404);

    const otherSession = await signedInPage(browser, otherIdentity, "/account/collections");
    contexts.push(otherSession.context);
    expect(
      (
        await otherSession.page.request.get(`/account/collections/${collectionId}`)
      ).status(),
    ).toBe(404);
    expect((await otherSession.page.request.get(publicPath)).status()).toBe(404);

    await ownerSession.page.getByLabel("Visibility").selectOption("public");
    await ownerSession.page.getByRole("button", { name: "Save details" }).click();
    await expect(
      ownerSession.page.getByText("Private management · revision 6"),
    ).toBeVisible();
    await anonymousPage.goto(publicPath);
    await expect(
      anonymousPage.getByRole("heading", { name: "A browser-tested Vilnius sequence" }),
    ).toBeVisible();
    expect(await anonymousPage.locator("ol li h2").allTextContents()).toEqual(
      expectedOrder,
    );
    await capture(anonymousPage, "02-public-member-collection-anonymous");

    await anonymousPage.goto("/collections/four-versions-of-vilnius-collection");
    await expect(anonymousPage.getByText(/editorial collection/i)).toBeVisible();
    await expect(anonymousPage.locator("ol li")).toHaveCount(4);
    await capture(anonymousPage, "03-public-editorial-collection");

    await ownerSession.page.setViewportSize({ width: 320, height: 720 });
    await ownerSession.page.goto(`/account/collections/${collectionId}`);
    expect(
      await ownerSession.page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    const removeButton = ownerSession.page.getByRole("button", { name: "Remove" }).first();
    expect((await removeButton.boundingBox())?.height).toBeGreaterThanOrEqual(44);
    await capture(ownerSession.page, "04-collection-manager-mobile-320");
    expect(errors).toEqual([]);
  } finally {
    await Promise.all(contexts.map((context) => context.close()));
    await cleanup(collectionIds, [], [], [owner.id, other.id]);
  }
});

test("Flows C–E and F — authored route, one-map Journey, event truth, and private route", async ({
  browser,
  page,
}) => {
  const ownerIdentity = makeIdentity("Stage11RouteOwner");
  const otherIdentity = makeIdentity("Stage11RouteOther");
  const [owner, other] = await Promise.all([
    createConfirmedUser(ownerIdentity),
    createConfirmedUser(otherIdentity),
  ]);
  const contexts: BrowserContext[] = [];
  const routeIds: string[] = [];
  const eventIds: string[] = [];
  const errors: string[] = [];
  try {
    page.on("pageerror", (error) => errors.push(error.message));
    const ownerClient = callerClient();
    assert.ifError(
      (
        await ownerClient.auth.signInWithPassword({
          email: ownerIdentity.email,
          password: ownerIdentity.password,
        })
      ).error,
    );
    const routeCreate = await ownerClient.rpc("route_command", {
      p_operation_id: crypto.randomUUID(),
      p_command: "create",
      p_payload: {
        title: "Private browser route",
        summary:
          "A private route used only to verify owner and other-member browser boundaries.",
        mode: "walk",
      } as Json,
    });
    assert.ifError(routeCreate.error);
    const routeResult = routeCreate.data as { id: string; slug: string; revision: number };
    routeIds.push(routeResult.id);
    let routeRevision = routeResult.revision;
    for (const placeKey of ["vno-004", "vno-002"]) {
      const point = await ownerClient.rpc("route_command", {
        p_operation_id: crypto.randomUUID(),
        p_command: "point_add",
        p_payload: {
          route_id: routeResult.id,
          expected_revision: routeRevision,
          place_key: placeKey,
          stop_note: "A controlled private route stop.",
          dwell_minutes: 15,
        } as Json,
      });
      assert.ifError(point.error);
      routeRevision = (point.data as { revision: number }).revision;
    }

    const ownerSession = await signedInPage(browser, ownerIdentity, "/account");
    const otherSession = await signedInPage(browser, otherIdentity, "/account");
    contexts.push(ownerSession.context, otherSession.context);
    const ownerPrivate = await ownerSession.page.request.get(`/routes/${routeResult.slug}`);
    expect(ownerPrivate.status()).toBe(200);
    expect(
      (await otherSession.page.request.get(`/routes/${routeResult.slug}`)).status(),
    ).toBe(404);
    expect((await page.request.get(`/routes/${routeResult.slug}`)).status()).toBe(404);

    await page.goto("/routes/four-versions-of-vilnius");
    await expect(
      page.getByRole("heading", { name: "Four versions of Vilnius" }),
    ).toBeVisible();
    await expect(
      page.getByText(/story connector—not directions, navigation, or an optimized route/i),
    ).toBeVisible();
    await expect(page.locator("#route-stops ol li")).toHaveCount(4);
    await expect(page.locator("canvas")).toHaveCount(1);
    await expect(page.locator('[data-map-status="ready"]')).toBeVisible({
      timeout: 30_000,
    });
    await page.getByRole("button", { name: "Focus next stop" }).click();
    await expect(page.getByRole("button", { name: /02 MO Museum/i })).toHaveAttribute(
      "aria-current",
      "step",
    );
    await capture(page, "05-authored-route-focused-stop");

    await page.goto("/explore");
    const map = page.locator('[data-map-status="ready"]');
    await expect(map).toBeVisible({ timeout: 30_000 });
    await expect(page.locator("canvas")).toHaveCount(1);
    await page.getByRole("button", { name: /Make me a journey/ }).click();
    await expect(page.locator(".explore-experience")).toHaveAttribute(
      "data-mode",
      "journey",
    );
    await expect(page.getByText("Four versions of Vilnius", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Open next stop" }).click();
    await page.getByRole("button", { name: "Mark found" }).click();
    await page.getByRole("button", { name: /Continue to next stop/ }).click();
    await expect(page.getByText("Stop 2 of 4")).toBeVisible();
    await expect(map).toHaveAttribute("data-map-initializations", "1");
    await page.goBack();
    await expect(page.locator("canvas")).toHaveCount(1);
    await expect(map).toHaveAttribute("data-map-initializations", "1");
    await capture(page, "06-explore-journey-one-map");

    const draftEventId = crypto.randomUUID();
    eventIds.push(draftEventId);
    assert.ifError(
      (
        await admin.from("events").insert({
          id: draftEventId,
          slug: `stage11-browser-draft-${draftEventId.slice(0, 8)}`,
          title: "Unpublished browser event",
          summary:
            "A controlled unpublished event that must remain absent from public product reads.",
          starts_at: "2026-10-01T10:00:00.000Z",
          ends_at: "2026-10-01T12:00:00.000Z",
          time_zone: "Europe/Vilnius",
          venue_location: "POINT(25.2877 54.6859)",
          source_kind: "editorial",
          source_url: "https://example.org/stage11-browser-draft",
          source_observed_at: "2026-09-07T00:00:00.000Z",
          publication_state: "draft",
          moderation_state: "pending",
        })
      ).error,
    );
    expect(
      (
        await page.request.get(`/events/stage11-browser-draft-${draftEventId.slice(0, 8)}`)
      ).status(),
    ).toBe(404);

    await page.goto("/events/swedbank-vilnius-marathon-2026");
    await expect(
      page.getByRole("heading", { name: "Swedbank Vilnius Marathon 2026" }),
    ).toBeVisible();
    await expect(page.getByText(/Sunday, 13 September 2026.*06:30/)).toBeVisible();
    await expect(page.getByText(/Sunday, 13 September 2026.*18:00/)).toBeVisible();
    await expect(page.getByText("Europe/Vilnius")).toBeVisible();
    await expect(page.getByText(/Katedros aikštė/)).toBeVisible();
    await expect(
      page.getByText(/Source record: swedbank-vilnius-marathon-2026/),
    ).toBeVisible();
    await expect(page.getByRole("link", { name: /Event source/ })).toHaveAttribute(
      "href",
      "https://www.vilniausmaratonas.lt/en/programa/",
    );
    await capture(page, "07-verified-event-detail");

    const reviewPaths = [
      "/design-review/collections",
      "/design-review/routes?state=selected",
      "/design-review/routes?state=path",
      "/design-review/routes?state=empty",
      "/design-review/routes?state=error",
      "/design-review/events",
    ];
    const isReleaseEvidenceRun = Boolean(process.env.STAGE12_EVIDENCE_ROOT);
    for (const reviewPath of reviewPaths) {
      const response = await page.goto(reviewPath);
      expect(response?.status()).toBe(isReleaseEvidenceRun ? 404 : 200);
    }
    if (!isReleaseEvidenceRun) {
      await page.goto("/design-review/routes?state=selected");
      await expect(
        page.getByRole("button", { name: /Geographic story beat/i }),
      ).toHaveAttribute("aria-current", "step");
      await page.setViewportSize({ width: 390, height: 844 });
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      ).toBe(true);
      await capture(page, "08-route-selected-mobile-390");
    }
    await page.setViewportSize({ width: 320, height: 720 });
    await page.goto("/events/swedbank-vilnius-marathon-2026");
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    ).toBe(true);
    await capture(page, "09-event-mobile-320");
    if (!isReleaseEvidenceRun) {
      await page.goto("/design-review/collections");
      await expect(page.locator('[data-development-review="collections"]')).toBeVisible();
      await capture(page, "10-development-collection-states");
    }
    expect(errors).toEqual([]);
  } finally {
    await Promise.all(contexts.map((context) => context.close()));
    await cleanup([], routeIds, eventIds, [owner.id, other.id]);
  }
});
