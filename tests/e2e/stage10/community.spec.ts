import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

import { expect, test, type Browser, type Page } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";

import type { Database, Json } from "../../../src/lib/supabase/database.types";
import {
  admin,
  createConfirmedUser,
  makeIdentity,
  type LocalTestIdentity,
} from "../stage6/local-auth";

const baseURL = "http://localhost:3000";
const stage10EvidenceRoot = process.env.STAGE12_EVIDENCE_ROOT
  ? path.join(process.env.STAGE12_EVIDENCE_ROOT, "stage-10")
  : "artifacts/stage-10";
const evidence = path.resolve(stage10EvidenceRoot, "screenshots");
mkdirSync(evidence, { recursive: true });

function localPsql(sql: string) {
  const lookup = spawnSync(
    "docker",
    [
      "ps",
      "--filter",
      "label=com.supabase.cli.project=vilnius-discovery",
      "--filter",
      "name=db",
      "-q",
    ],
    { encoding: "utf8" },
  );
  assert.equal(lookup.status, 0, lookup.stderr);
  const container = lookup.stdout.trim().split(/\r?\n/).find(Boolean);
  assert(container, "Local Supabase database container is required.");
  const result = spawnSync(
    "docker",
    [
      "exec",
      "-i",
      container,
      "psql",
      "-U",
      "postgres",
      "-d",
      "postgres",
      "-v",
      "ON_ERROR_STOP=1",
      "-c",
      sql,
    ],
    { encoding: "utf8" },
  );
  assert.equal(result.status, 0, result.stderr);
}

async function pageFor(
  browser: Browser,
  identity: LocalTestIdentity,
  returnTo = "/contribute",
) {
  const context = await browser.newContext({
    baseURL,
    viewport: { width: 1365, height: 900 },
  });
  const page = await context.newPage();
  await page.goto(`/sign-in?returnTo=${encodeURIComponent(returnTo)}`);
  await page.getByLabel("Email").fill(identity.email);
  await page.getByLabel("Password", { exact: true }).fill(identity.password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect.poll(() => new URL(page.url()).pathname).toBe(returnTo.split("?")[0]);
  return { context, page };
}

async function capture(page: Page, name: string) {
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({
    path: path.join(evidence, `${name}.png`),
    fullPage: true,
    caret: "initial",
  });
}

async function cleanup(userIds: string[]) {
  const ids = userIds.filter((id) => /^[0-9a-f-]{36}$/i.test(id));
  if (ids.length) {
    const literals = ids.map((id) => `'${id}'::uuid`).join(",");
    localPsql(
      `delete from public.reports where reporter_id in (${literals});
       delete from public.submission_votes where user_id in (${literals}) or submission_id in (select id from public.submissions where author_id in (${literals}));
       delete from public.reviews where author_id in (${literals});
       delete from public.submissions where author_id in (${literals});
       delete from public.user_place_interactions where user_id in (${literals});
       delete from private.community_operations where user_id in (${literals});
       delete from private.moderator_accounts where user_id in (${literals});`,
    );
  }
  for (const id of ids) assert.ifError((await admin.auth.admin.deleteUser(id)).error);
}

test("Flows A–G — proposals, correction, review, vote, report, moderation and attacks", async ({
  browser,
}) => {
  const authorIdentity = makeIdentity("CommunityAuthor");
  const voterIdentity = makeIdentity("CommunityVoter");
  const moderatorIdentity = makeIdentity("CommunityModerator");
  const users = await Promise.all([
    createConfirmedUser(authorIdentity),
    createConfirmedUser(voterIdentity),
    createConfirmedUser(moderatorIdentity),
  ]);
  const contexts: Awaited<ReturnType<typeof pageFor>>["context"][] = [];
  const errors: string[] = [];
  try {
    localPsql(
      `insert into private.moderator_accounts(user_id,active) values ('${users[2].id}'::uuid,true)`,
    );
    const authorSession = await pageFor(browser, authorIdentity);
    const voterSession = await pageFor(browser, voterIdentity);
    const moderatorSession = await pageFor(browser, moderatorIdentity, "/moderate");
    contexts.push(authorSession.context, voterSession.context, moderatorSession.context);
    for (const session of [authorSession, voterSession, moderatorSession])
      session.page.on("pageerror", (error) => errors.push(error.message));

    const proposalName = `Stage Ten Pocket ${Date.now()}`;
    await authorSession.page.goto("/contribute/new");
    await authorSession.page.getByLabel("Name").fill(proposalName);
    await authorSession.page.getByLabel("Category").selectOption("art");
    await authorSession.page
      .getByLabel("Address or location note")
      .fill("Stage Ten g. 10, Vilnius");
    await authorSession.page
      .getByLabel("Factual description")
      .fill("A source-backed Vilnius place lead awaiting deliberate editorial curation.");
    await authorSession.page
      .getByLabel("Why should a reviewer consider this?")
      .fill(
        "This proposal supplies specific local context and remains non-canonical evidence.",
      );
    await authorSession.page
      .getByLabel("Evidence URLs, one per line")
      .fill("https://example.org/stage-ten-place");
    await expect(
      authorSession.page.getByRole("button", { name: "Confirm map crosshair" }),
    ).toBeEnabled({ timeout: 30_000 });
    await authorSession.page.getByRole("button", { name: "Confirm map crosshair" }).click();
    await capture(authorSession.page, "01-new-place-complete");
    await authorSession.page.getByRole("button", { name: "Submit for review" }).click();
    await expect(
      authorSession.page.getByText(/Change recorded.*state: submitted/),
    ).toBeVisible();
    await authorSession.page.goto("/contribute");
    const authorProposal = authorSession.page
      .locator("article")
      .filter({ hasText: proposalName });
    const proposalHref = await authorProposal
      .getByRole("link", { name: "Open proposal" })
      .getAttribute("href");
    assert(proposalHref);
    const proposalId = proposalHref.split("/").at(-1)!;
    await expect(authorProposal).toContainText("submitted");

    await moderatorSession.page.goto("/moderate");
    const moderationLink = moderatorSession.page
      .locator('a[href^="/moderate/submission/"]')
      .filter({ hasText: proposalName });
    await moderationLink.click();
    await moderatorSession.page
      .getByLabel("Private moderator note")
      .fill("Evidence is ready for an explicit moderation review.");
    await moderatorSession.page.getByRole("button", { name: "Begin review" }).click();
    await expect(
      moderatorSession.page.getByText("Current state: under_review"),
    ).toBeVisible();
    await capture(moderatorSession.page, "02-moderator-proposal-detail");

    await voterSession.page.goto("/contribute");
    await voterSession.page
      .locator("article")
      .filter({ hasText: proposalName })
      .getByRole("link", { name: "Open proposal" })
      .click();
    await voterSession.page.getByRole("button", { name: "Confirm", exact: true }).click();
    await expect(voterSession.page.getByText("1 support · 0 challenge")).toBeVisible();
    await voterSession.page.getByRole("button", { name: "Confirm", exact: true }).click();
    await expect(voterSession.page.getByText("1 support · 0 challenge")).toBeVisible();
    await voterSession.page.getByRole("button", { name: "Challenge", exact: true }).click();
    await expect(voterSession.page.getByText("0 support · 1 challenge")).toBeVisible();
    await capture(voterSession.page, "03-proposal-challenge-evidence");

    await moderatorSession.page.goto(`/moderate/submission/${proposalId}`);
    await moderatorSession.page
      .getByLabel("Private moderator note")
      .fill("Evidence is accepted for later editorial curation without publication.");
    await moderatorSession.page
      .getByRole("button", { name: "Accept for curation" })
      .click();
    await expect(
      moderatorSession.page.getByText("Current state: accepted_for_curation"),
    ).toBeVisible();
    expect(
      (await admin.from("places").select("id").eq("canonical_name", proposalName)).data,
    ).toHaveLength(0);

    await authorSession.page.goto("/discoveries/open-gallery");
    await authorSession.page.getByRole("link", { name: "Suggest a correction" }).click();
    const correctionName = "Open Gallery — proposed naming evidence";
    await authorSession.page.getByLabel("Name").fill(correctionName);
    await authorSession.page
      .getByLabel("Why should a reviewer consider this?")
      .fill(
        "The linked public source indicates a naming clarification for editorial review.",
      );
    await authorSession.page
      .getByLabel("Evidence URLs, one per line")
      .fill("https://example.org/open-gallery-correction");
    await authorSession.page.getByRole("button", { name: "Submit for review" }).click();
    await expect(
      authorSession.page.getByText(/Change recorded.*state: submitted/),
    ).toBeVisible();
    await capture(authorSession.page, "04-correction-field-level");
    await authorSession.page.goto("/contribute");
    const correctionHref = await authorSession.page
      .locator("article")
      .filter({ hasText: correctionName })
      .getByRole("link", { name: "Open proposal" })
      .getAttribute("href");
    assert(correctionHref);
    const privateResponse = await voterSession.page.goto(correctionHref);
    expect(privateResponse?.status()).toBe(404);
    await authorSession.page.goto("/discoveries/open-gallery");
    await expect(
      authorSession.page.getByRole("heading", { name: "Open Gallery", exact: true }),
    ).toBeVisible();
    await moderatorSession.page.goto("/moderate");
    await moderatorSession.page
      .locator('a[href^="/moderate/submission/"]')
      .filter({ hasText: correctionName })
      .click();
    await expect(moderatorSession.page.getByText("Current: Open Gallery")).toBeVisible();

    await authorSession.page.goto("/discoveries/open-gallery");
    await authorSession.page.getByRole("link", { name: "Add your experience" }).click();
    const reviewBody =
      "A grounded weekday visit with useful atmosphere and quietness context.";
    await authorSession.page.getByLabel("What did you notice?").fill(reviewBody);
    await authorSession.page.getByLabel("Visit context").fill("weekday afternoon");
    await authorSession.page.getByLabel("Month visited").fill("2026-08");
    await authorSession.page.getByLabel("quiet").selectOption("1");
    await authorSession.page.getByLabel("unexpected").selectOption("-1");
    await authorSession.page.getByRole("button", { name: "Submit experience" }).click();
    await expect(
      authorSession.page.getByText(/Change recorded.*state: pending/),
    ).toBeVisible();
    await moderatorSession.page.goto("/moderate");
    const reviewLink = moderatorSession.page
      .locator('a[href^="/moderate/review/"]')
      .filter({ hasText: "Open Gallery" });
    const reviewHref = await reviewLink.getAttribute("href");
    assert(reviewHref);
    const reviewId = reviewHref.split("/").at(-1)!;
    await reviewLink.click();
    await expect(
      moderatorSession.page.getByText(reviewBody, { exact: true }),
    ).toBeVisible();
    await moderatorSession.page
      .getByLabel("Private moderator note")
      .fill("This specific experience is suitable for restrained community context.");
    await moderatorSession.page.getByRole("button", { name: "Publish" }).click();
    await expect(
      moderatorSession.page.getByText("Current state: published", { exact: true }),
    ).toBeVisible();

    const anonymousContext = await browser.newContext({
      baseURL,
      viewport: { width: 1365, height: 900 },
    });
    contexts.push(anonymousContext);
    const anonymousPage = await anonymousContext.newPage();
    anonymousPage.on("pageerror", (error) => errors.push(error.message));
    await anonymousPage.goto("/discoveries/open-gallery");
    await expect(anonymousPage.getByText(reviewBody, { exact: true })).toBeVisible();
    await expect(
      anonymousPage.getByText("Individual observations are not a consensus."),
    ).toBeVisible();
    await capture(anonymousPage, "05-published-low-sample-context");

    await voterSession.page.goto("/discoveries/open-gallery");
    await voterSession.page.getByRole("link", { name: "Report this review" }).click();
    await voterSession.page
      .getByLabel("Details")
      .fill("Private evidence for a moderator to assess.");
    await voterSession.page.getByRole("button", { name: "Send private report" }).click();
    await expect(voterSession.page.getByText(/Change recorded.*state: open/)).toBeVisible();
    await voterSession.page.goto("/contribute");
    await expect(voterSession.page.getByText("Private report · open")).toBeVisible();
    await authorSession.page.goto("/contribute");
    await expect(authorSession.page.getByText("Private report · open")).toHaveCount(0);

    await moderatorSession.page.goto("/moderate");
    await moderatorSession.page.locator('a[href^="/moderate/report/"]').click();
    await expect(
      moderatorSession.page.locator("pre").filter({ hasText: reviewBody }),
    ).toBeVisible();
    await moderatorSession.page
      .getByLabel("Private moderator note")
      .fill("The report is now under deliberate review.");
    await moderatorSession.page.getByRole("button", { name: "Begin review" }).click();
    await expect(
      moderatorSession.page.getByText("Current state: under_review"),
    ).toBeVisible();
    await moderatorSession.page
      .getByLabel("Private moderator note")
      .fill("The report has been assessed and resolved with retained history.");
    await moderatorSession.page.getByRole("button", { name: "Resolve" }).click();
    await expect(moderatorSession.page.getByText("Current state: resolved")).toBeVisible();
    await expect(
      moderatorSession.page.getByRole("listitem").filter({ hasText: "resolve" }),
    ).toBeVisible();
    await capture(moderatorSession.page, "06-private-report-audit");

    const denied = await authorSession.page.goto("/moderate");
    expect(denied?.status()).toBe(404);
    const apiUrl = process.env.SUPABASE_URL;
    const publishableKey = process.env.SUPABASE_PUBLISHABLE_KEY;
    assert(apiUrl && publishableKey);
    const direct = createClient<Database>(apiUrl, publishableKey, {
      auth: { autoRefreshToken: false, detectSessionInUrl: false, persistSession: false },
    });
    assert.ifError(
      (
        await direct.auth.signInWithPassword({
          email: authorIdentity.email,
          password: authorIdentity.password,
        })
      ).error,
    );
    const canonicalAttack = await direct
      .from("places")
      .update({ canonical_name: "Forged Stage Ten canonical name" })
      .eq("stable_key", "vno-001");
    expect(canonicalAttack.error).toBeTruthy();
    const moderatorAttack = await direct.rpc("community_command", {
      p_operation_id: crypto.randomUUID(),
      p_command: "moderate",
      p_payload: {
        kind: "review",
        id: reviewId,
        expected_revision: 2,
        action: "hide",
        note: "A normal user cannot moderate even with a discovered RPC name.",
      } as Json,
    });
    expect(moderatorAttack.error).toBeTruthy();

    const timings: number[] = [];
    for (let index = 0; index < 5; index++) {
      const started = performance.now();
      const response = await anonymousPage.request.get("/discoveries/open-gallery");
      expect(response.status()).toBe(200);
      timings.push(Number((performance.now() - started).toFixed(2)));
    }
    writeFileSync(
      path.resolve(stage10EvidenceRoot, "community-detail-timings.json"),
      `${JSON.stringify({ readingsMs: timings, environment: "Local Next.js development server; browser round trip included; not a production or physical-device claim." }, null, 2)}\n`,
    );
    expect(errors).toEqual([]);
  } finally {
    await Promise.all(contexts.map((context) => context.close()));
    await cleanup(users.map((user) => user.id));
  }
});

test("mobile and development review — 390px and 320px remain usable", async ({
  browser,
  page,
}) => {
  const identity = makeIdentity("CommunityMobile");
  const user = await createConfirmedUser(identity);
  let context: Awaited<ReturnType<typeof pageFor>>["context"] | null = null;
  try {
    const session = await pageFor(browser, identity);
    context = session.context;
    await session.page.setViewportSize({ width: 390, height: 844 });
    await session.page.goto("/contribute/new");
    await expect(
      session.page.getByRole("button", { name: "Submit for review" }),
    ).toBeVisible();
    await expect(
      session.page.getByRole("button", { name: "Confirm map crosshair" }),
    ).toBeEnabled({ timeout: 30_000 });
    expect(
      await session.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    ).toBe(true);
    await session.page.getByLabel("Why should a reviewer consider this?").focus();
    await capture(session.page, "07-mobile-390-contribution");

    await session.page.setViewportSize({ width: 320, height: 720 });
    expect(
      await session.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    ).toBe(true);
    const submit = session.page.getByRole("button", { name: "Submit for review" });
    const box = await submit.boundingBox();
    expect(box?.height).toBeGreaterThanOrEqual(44);
    await capture(session.page, "08-mobile-320-contribution");
    await session.page.goto("/contribute/review/open-gallery");
    await expect(
      session.page.getByRole("button", { name: "Submit experience" }),
    ).toBeVisible();
    expect(
      await session.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    ).toBe(true);
    await capture(session.page, "09-mobile-320-review");

    await page.goto("/design-review/community");
    await expect(page.locator('[data-development-review="community"]')).toBeVisible();
    await capture(page, "10-development-community-states");
  } finally {
    await context?.close();
    await cleanup([user.id]);
  }
});
