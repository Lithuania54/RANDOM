import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";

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
function createProductClient() {
  return createClient<Database>(apiUrl, publishableKey, { auth: authOptions });
}

const anon = createProductClient();
type ProductClient = ReturnType<typeof createProductClient>;
const users = [
  {
    email: "stage6-user-a@test.invalid",
    displayName: "Stage 6 User A",
    password: `A1-${randomBytes(18).toString("base64url")}`,
  },
  {
    email: "stage6-user-b@test.invalid",
    displayName: "Stage 6 User B",
    password: `B2-${randomBytes(18).toString("base64url")}`,
  },
];

async function removeExistingTestUsers() {
  const { data, error } = await admin.auth.admin.listUsers({ perPage: 1000 });
  assert.ifError(error);
  for (const user of data.users) {
    if (users.some((candidate) => candidate.email === user.email)) {
      const { error: deleteError } = await admin.auth.admin.deleteUser(user.id);
      assert.ifError(deleteError);
    }
  }
}

async function createAuthenticatedClient(candidate: (typeof users)[number]) {
  const { data: created, error: createError } = await admin.auth.admin.createUser({
    email: candidate.email,
    password: candidate.password,
    email_confirm: true,
    user_metadata: { display_name: candidate.displayName },
  });
  assert.ifError(createError);
  assert(created.user, "Admin-created local user should be returned");

  const client = createProductClient();
  const { data: signedIn, error: signInError } = await client.auth.signInWithPassword({
    email: candidate.email,
    password: candidate.password,
  });
  assert.ifError(signInError);
  assert.equal(signedIn.user?.id, created.user.id);
  return { client, id: created.user.id };
}

function assertDenied(error: { code?: string; message?: string } | null) {
  assert(error, "The unauthorized operation should return an error");
  assert(
    error.code === "42501" ||
      /permission denied|row-level security/i.test(error.message ?? ""),
    "The denial should originate from database grants or RLS",
  );
}

async function verifyPrivateBoundaries(
  userA: { client: ProductClient; id: string },
  userB: { client: ProductClient; id: string },
) {
  const { data: ownProfile, error: profileError } = await userA.client
    .from("profiles")
    .select("display_name, contributor_status")
    .eq("id", userA.id)
    .single();
  assert.ifError(profileError);
  assert.deepEqual(ownProfile, {
    contributor_status: "member",
    display_name: "Stage 6 User A",
  });

  assertDenied(
    (
      await userA.client
        .from("profiles")
        .update({ contributor_status: "trusted" })
        .eq("id", userA.id)
    ).error,
  );
  assertDenied(
    (await userA.client.from("profiles").insert({ id: userA.id, display_name: "Forged" }))
      .error,
  );
  const renamed = await userA.client
    .from("profiles")
    .update({ display_name: "Renamed explorer" })
    .eq("id", userA.id)
    .select("display_name,contributor_status")
    .single();
  assert.ifError(renamed.error);
  assert.deepEqual(renamed.data, {
    display_name: "Renamed explorer",
    contributor_status: "member",
  });

  const { data: ownSettings, error: ownSettingsError } = await userA.client
    .from("profile_settings")
    .select("onboarding_state")
    .eq("user_id", userA.id)
    .single();
  assert.ifError(ownSettingsError);
  assert.equal(ownSettings.onboarding_state, "not_started");

  const { error: updateError } = await userA.client
    .from("profile_settings")
    .update({ home_locale: "lt-LT" })
    .eq("user_id", userA.id);
  assertDenied(updateError);

  const { data: crossUserRows, error: crossUserReadError } = await userB.client
    .from("profile_settings")
    .select("user_id")
    .eq("user_id", userA.id);
  assert.ifError(crossUserReadError);
  assert.equal(crossUserRows.length, 0, "User B must not read User A's settings");

  const { error: crossUserWriteError } = await userB.client
    .from("profile_settings")
    .update({ home_locale: "en-GB" })
    .eq("user_id", userA.id);
  assertDenied(crossUserWriteError);

  const { data: persistedSettings, error: persistedSettingsError } = await userA.client
    .from("profile_settings")
    .select("home_locale")
    .eq("user_id", userA.id)
    .single();
  assert.ifError(persistedSettingsError);
  assert.equal(persistedSettings.home_locale, null);

  const { data: quietTrait, error: traitError } = await anon
    .from("trait_definitions")
    .select("id")
    .eq("stable_key", "quiet")
    .single();
  assert.ifError(traitError);

  const { error: crossUserInsertError } = await userB.client
    .from("user_preferences")
    .insert({
      source: "manual",
      trait_id: quietTrait.id,
      user_id: userA.id,
      value: 0.5,
    });
  assertDenied(crossUserInsertError);

  const { error: anonPrivateError } = await anon.from("profile_settings").select("user_id");
  assertDenied(anonPrivateError);

  const { data: publicDiscoveries, error: discoveryError } = await anon.rpc(
    "discoveries_near",
    {
      p_latitude: 54.6872,
      p_longitude: 25.2866,
      p_radius_m: 5000,
      p_result_limit: 10,
    },
  );
  assert.ifError(discoveryError);
  assert.equal(publicDiscoveries.length, 10);
}

await removeExistingTestUsers();
try {
  const [userA, userB] = await Promise.all(users.map(createAuthenticatedClient));
  await verifyPrivateBoundaries(userA, userB);
  console.log(
    "Real-session auth/RLS integration passed: profile sync, own reads, raw settings mutation denial, cross-user denial, anonymous denial, and public discovery read.",
  );
} finally {
  await removeExistingTestUsers();
}
