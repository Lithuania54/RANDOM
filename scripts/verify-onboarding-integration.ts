import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";

import { createClient } from "@supabase/supabase-js";

import type { Database } from "../src/lib/supabase/database.types";

function requiredEnvironment(name: string): string {
  const value = process.env[name];
  assert(value, `${name} is required`);
  return value;
}

const apiUrl = requiredEnvironment("SUPABASE_URL");
const publishableKey = requiredEnvironment("SUPABASE_PUBLISHABLE_KEY");
const adminKey = requiredEnvironment("SUPABASE_TEST_ADMIN_KEY");
const authOptions = {
  autoRefreshToken: false,
  detectSessionInUrl: false,
  persistSession: false,
} as const;

const admin = createClient<Database>(apiUrl, adminKey, { auth: authOptions });
const anon = createClient<Database>(apiUrl, publishableKey, { auth: authOptions });

function productClient() {
  return createClient<Database>(apiUrl, publishableKey, { auth: authOptions });
}

const users = [
  {
    email: "stage7-session-a@test.invalid",
    displayName: "Stage 7 Session A",
    password: `A7-${randomBytes(18).toString("base64url")}`,
  },
  {
    email: "stage7-session-b@test.invalid",
    displayName: "Stage 7 Session B",
    password: `B7-${randomBytes(18).toString("base64url")}`,
  },
];

type ProductClient = ReturnType<typeof productClient>;

async function removeTestUsers() {
  const { data, error } = await admin.auth.admin.listUsers({ perPage: 1000 });
  assert.ifError(error);
  for (const user of data.users) {
    if (users.some((candidate) => candidate.email === user.email)) {
      const { error: deleteError } = await admin.auth.admin.deleteUser(user.id);
      assert.ifError(deleteError);
    }
  }
}

async function createAuthenticatedUser(candidate: (typeof users)[number]) {
  const { data: created, error: createError } = await admin.auth.admin.createUser({
    email: candidate.email,
    password: candidate.password,
    email_confirm: true,
    user_metadata: { display_name: candidate.displayName },
  });
  assert.ifError(createError);
  assert(created.user);

  const client = productClient();
  const { data: signedIn, error: signInError } = await client.auth.signInWithPassword({
    email: candidate.email,
    password: candidate.password,
  });
  assert.ifError(signInError);
  assert.equal(signedIn.user?.id, created.user.id);
  return { client, id: created.user.id };
}

function assertDenied(error: { code?: string; message?: string } | null) {
  assert(error, "The private operation should be denied");
  assert(
    error.code === "42501" ||
      /permission denied|row-level security/i.test(error.message ?? ""),
    `Expected a grants/RLS denial, received ${error.code ?? "unknown"}`,
  );
}

async function verifyOwnerPersistence(userA: { client: ProductClient; id: string }) {
  const { data: initial, error: initialError } = await userA.client
    .from("profile_settings")
    .select("onboarding_state, onboarding_revision")
    .single();
  assert.ifError(initialError);
  assert.deepEqual(initial, { onboarding_revision: 0, onboarding_state: "not_started" });

  const startOperation = randomUUID();
  const { data: start, error: startError } = await userA.client.rpc(
    "set_onboarding_state",
    {
      p_current_question_id: "garden-or-market",
      p_expected_revision: 0,
      p_onboarding_version: "vilnius-taste-v1",
      p_operation_id: startOperation,
      p_state: "in_progress",
    },
  );
  assert.ifError(startError);
  assert.equal(start[0]?.new_revision, 1);

  const answerOperation = randomUUID();
  const answerArguments = {
    p_answer_key: "a",
    p_current_question_id: "old-walls-or-new-lines",
    p_expected_revision: 1,
    p_onboarding_version: "vilnius-taste-v1",
    p_operation_id: answerOperation,
    p_preferences: [
      { stable_key: "quiet", value: 0.42, confidence: 0.18 },
      { stable_key: "outdoor", value: 0.28, confidence: 0.12 },
    ],
    p_question_id: "garden-or-market",
    p_state: "in_progress",
  };
  const { data: saved, error: saveError } = await userA.client.rpc(
    "save_onboarding_answer",
    answerArguments,
  );
  assert.ifError(saveError);
  assert.equal(saved[0]?.new_revision, 2);
  assert.equal(saved[0]?.was_duplicate, false);

  const { data: duplicate, error: duplicateError } = await userA.client.rpc(
    "save_onboarding_answer",
    answerArguments,
  );
  assert.ifError(duplicateError);
  assert.equal(duplicate[0]?.new_revision, 2);
  assert.equal(duplicate[0]?.was_duplicate, true);

  const [{ data: answers }, { data: preferences }, { data: events }] = await Promise.all([
    userA.client.from("onboarding_answers").select("question_id, answer_key"),
    userA.client.from("user_preferences").select("value, confidence, source, rule_version"),
    userA.client.from("onboarding_events").select("event_type, revision").order("revision"),
  ]);
  assert.deepEqual(answers, [{ answer_key: "a", question_id: "garden-or-market" }]);
  assert.equal(preferences?.length, 2);
  assert(preferences?.every((preference) => preference.source === "onboarding"));
  assert(
    preferences?.every((preference) => preference.rule_version === "vilnius-taste-v1"),
  );
  assert.deepEqual(
    events?.map((event) => event.event_type),
    ["start", "answer"],
  );
}

async function verifyPrivateBoundaries(
  userA: { client: ProductClient; id: string },
  userB: { client: ProductClient; id: string },
) {
  const { data: otherAnswers, error: otherAnswersError } = await userB.client
    .from("onboarding_answers")
    .select("question_id")
    .eq("user_id", userA.id);
  assert.ifError(otherAnswersError);
  assert.equal(otherAnswers.length, 0);

  const { data: otherEvents, error: otherEventsError } = await userB.client
    .from("onboarding_events")
    .select("event_type")
    .eq("user_id", userA.id);
  assert.ifError(otherEventsError);
  assert.equal(otherEvents.length, 0);

  const { data: otherPreferences, error: otherPreferencesError } = await userB.client
    .from("user_preferences")
    .select("value")
    .eq("user_id", userA.id);
  assert.ifError(otherPreferencesError);
  assert.equal(otherPreferences.length, 0);

  const { error: directWriteError } = await userB.client.from("onboarding_answers").insert({
    answer_key: "b",
    onboarding_version: "vilnius-taste-v1",
    question_id: "garden-or-market",
    user_id: userA.id,
  });
  assertDenied(directWriteError);

  const { error: anonAnswersError } = await anon
    .from("onboarding_answers")
    .select("user_id");
  assertDenied(anonAnswersError);
  const { error: anonPreferencesError } = await anon
    .from("user_preferences")
    .select("user_id");
  assertDenied(anonPreferencesError);

  const { error: skipError } = await userB.client.rpc("set_onboarding_state", {
    p_current_question_id: "side-street-or-landmark",
    p_expected_revision: 0,
    p_onboarding_version: "vilnius-taste-v1",
    p_operation_id: randomUUID(),
    p_state: "skipped",
  });
  assert.ifError(skipError);

  const { data: userASettings, error: userASettingsError } = await userA.client
    .from("profile_settings")
    .select("onboarding_revision, onboarding_state")
    .single();
  assert.ifError(userASettingsError);
  assert.deepEqual(userASettings, {
    onboarding_revision: 2,
    onboarding_state: "in_progress",
  });
}

await removeTestUsers();
try {
  const [userA, userB] = await Promise.all(users.map(createAuthenticatedUser));
  await verifyOwnerPersistence(userA);
  await verifyPrivateBoundaries(userA, userB);
  console.log(
    "Real-session Stage 7 integration passed: profile sync, owner answer/preference writes, idempotent retry, history privacy, cross-user isolation, and anonymous denial.",
  );
} finally {
  await removeTestUsers();
}
