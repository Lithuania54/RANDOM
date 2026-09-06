import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { randomBytes, randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import type { Database, Json } from "../src/lib/supabase/database.types";

const apiUrl = process.env.SUPABASE_URL;
const publishableKey = process.env.SUPABASE_PUBLISHABLE_KEY;
const adminKey = process.env.SUPABASE_TEST_ADMIN_KEY;
assert(apiUrl && publishableKey && adminKey, "Run through with-local-supabase.");
assert(/^https?:\/\/127\.0\.0\.1:\d+$/.test(apiUrl), "Local API URL required.");

const auth = { autoRefreshToken: false, detectSessionInUrl: false, persistSession: false };
const admin = createClient<Database>(apiUrl, adminKey, { auth });
const browserClient = () => createClient<Database>(apiUrl, publishableKey, { auth });
const users: string[] = [];

function localPsql(sql: string) {
  const containers = spawnSync(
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
  assert.equal(containers.status, 0, containers.stderr);
  const container = containers.stdout.trim().split(/\r?\n/).find(Boolean);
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

async function createUser(label: string) {
  const email = `stage10-${label}-${randomUUID()}@test.invalid`;
  const password = `C10-${randomBytes(18).toString("base64url")}`;
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { display_name: `Stage 10 ${label}` },
  });
  assert.ifError(error);
  assert(data.user);
  users.push(data.user.id);
  const client = browserClient();
  assert.ifError((await client.auth.signInWithPassword({ email, password })).error);
  return { id: data.user.id, client };
}

async function command(
  client: ReturnType<typeof browserClient>,
  commandName: string,
  payload: Record<string, unknown>,
) {
  return client.rpc("community_command", {
    p_operation_id: randomUUID(),
    p_command: commandName,
    p_payload: payload as Json,
  });
}

try {
  const [author, voter, other, moderator] = await Promise.all([
    createUser("Author"),
    createUser("Voter"),
    createUser("Other"),
    createUser("Moderator"),
  ]);
  assert(/^[0-9a-f-]{36}$/i.test(moderator.id));
  localPsql(
    `insert into private.moderator_accounts (user_id, active) values ('${moderator.id}'::uuid, true) on conflict (user_id) do update set active=true`,
  );

  const { data: placeRows, error: placeError } = await author.client
    .from("places")
    .select("id,updated_at")
    .limit(1);
  assert.ifError(placeError);
  const place = placeRows[0];
  assert(place);

  const create = await command(author.client, "submission_save", {
    expected_revision: 0,
    submission_type: "new_place",
    target_place_id: null,
    proposed_fields: {
      name: "Integration Community Place",
      category: "art",
      editorial_summary:
        "A complete integration proposal that remains community evidence until editorial curation.",
      official_address: "Integration g. 1, Vilnius",
    },
    longitude: 25.281,
    latitude: 54.681,
    evidence: ["https://example.org/community-integration"],
    reason: "A source-backed integration proposal for the moderation workflow.",
    base_updated_at: null,
    submit: true,
  });
  assert.ifError(create.error);
  const submissionId = (create.data as { id: string }).id;
  assert(submissionId);
  const authorSubmission = await author.client.rpc("community_read", {
    p_view: "submission",
    p_id: submissionId,
  });
  assert.ifError(authorSubmission.error);
  assert.equal((authorSubmission.data as { state: string }).state, "submitted");
  assert.equal(
    (
      await author.client
        .from("places")
        .select("id")
        .eq("slug", "integration-community-place")
    ).data?.length,
    0,
  );

  const normalModeration = await command(other.client, "moderate", {
    kind: "submission",
    id: submissionId,
    expected_revision: 1,
    action: "begin_review",
    note: "A normal user must not be able to begin moderation through a discovered RPC.",
  });
  assert(normalModeration.error);
  const begin = await command(moderator.client, "moderate", {
    kind: "submission",
    id: submissionId,
    expected_revision: 1,
    action: "begin_review",
    note: "The proposal is ready for a deliberate moderation review.",
  });
  assert.ifError(begin.error);
  assert.equal((begin.data as { state: string }).state, "under_review");

  assert(
    (
      await command(author.client, "vote", {
        submission_id: submissionId,
        vote_type: "support",
        expected_revision: 2,
      })
    ).error,
  );
  assert.ifError(
    (
      await command(voter.client, "vote", {
        submission_id: submissionId,
        vote_type: "support",
        expected_revision: 2,
      })
    ).error,
  );
  assert.ifError(
    (
      await command(voter.client, "vote", {
        submission_id: submissionId,
        vote_type: "challenge",
        expected_revision: 2,
      })
    ).error,
  );
  const proposal = await voter.client.rpc("community_read", {
    p_view: "submission",
    p_id: submissionId,
  });
  assert.ifError(proposal.error);
  assert.equal(
    (proposal.data as { my_vote: { vote_type: string } | null }).my_vote?.vote_type,
    "challenge",
  );

  assert.ifError(
    (
      await command(moderator.client, "moderate", {
        kind: "submission",
        id: submissionId,
        expected_revision: 2,
        action: "accept_for_curation",
        note: "The evidence is accepted for editorial curation without any canonical mutation.",
      })
    ).error,
  );
  assert(
    (
      await command(moderator.client, "moderate", {
        kind: "submission",
        id: submissionId,
        expected_revision: 3,
        action: "accept_for_curation",
        note: "A terminal accepted item cannot be accepted or applied twice.",
      })
    ).error,
  );

  const review = await command(author.client, "review_save", {
    place_id: place.id,
    expected_revision: 0,
    overall_value: 1,
    body: "A concise integration review with personal context and no star-rating claim.",
    visit_context: "weekday afternoon",
    visited_on: "2026-09-01",
    traits: { quiet: 1, atmospheric: 0, unexpected: -1 },
  });
  assert.ifError(review.error);
  const reviewId = (review.data as { id: string }).id;
  assert.ifError(
    (
      await command(moderator.client, "moderate", {
        kind: "review",
        id: reviewId,
        expected_revision: 1,
        action: "publish",
        note: "This grounded review is suitable as restrained community context.",
      })
    ).error,
  );
  assert.ifError(
    (
      await command(voter.client, "report_create", {
        target_type: "review",
        target_id: reviewId,
        reason: "incorrect",
        details: "Private moderation evidence.",
      })
    ).error,
  );
  const ownHome = await voter.client.rpc("community_read", { p_view: "home" });
  assert.ifError(ownHome.error);
  const ownHomeData = ownHome.data as { reports: Record<string, unknown>[] };
  assert.equal("resolution_note" in ownHomeData.reports[0], false);
  const otherHome = await other.client.rpc("community_read", { p_view: "home" });
  assert.ifError(otherHome.error);
  assert.equal((otherHome.data as { reports: unknown[] }).reports.length, 0);

  const forgedReviewEvent = await author.client.from("user_place_interactions").insert({
    user_id: author.id,
    place_id: place.id,
    event_name: "review_submitted",
    idempotency_key: randomUUID(),
  });
  assert(forgedReviewEvent.error);
  console.log("Stage 10 community real-session integration passed.");
} finally {
  if (users.length) {
    const literals = users
      .filter((id) => /^[0-9a-f-]{36}$/i.test(id))
      .map((id) => `'${id}'::uuid`)
      .join(",");
    if (literals) {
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
  }
  for (const id of users) assert.ifError((await admin.auth.admin.deleteUser(id)).error);
}
