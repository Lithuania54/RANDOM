import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "../src/lib/supabase/database.types";
const url = process.env.SUPABASE_URL!;
const options = {
  auth: { autoRefreshToken: false, detectSessionInUrl: false, persistSession: false },
};
const admin = createClient<Database>(url, process.env.SUPABASE_TEST_ADMIN_KEY!, options);
const client = () =>
  createClient<Database>(url, process.env.SUPABASE_PUBLISHABLE_KEY!, options);
const users: string[] = [];
try {
  const makeUser = async () => {
    const email = `stage9-${randomUUID()}@test.invalid`,
      password = `V9-${randomBytes(18).toString("base64url")}`;
    const created = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { display_name: "Save integration" },
    });
    assert.ifError(created.error);
    assert(created.data.user);
    users.push(created.data.user.id);
    const session = client();
    assert.ifError((await session.auth.signInWithPassword({ email, password })).error);
    return { session, id: created.data.user.id };
  };
  const a = await makeUser(),
    b = await makeUser();
  const operation = randomUUID();
  const intent = { p_discovery_id: "vno-001", p_saved: true, p_operation_id: operation };
  const concurrent = await Promise.all([
    a.session.rpc("set_saved_place", intent),
    a.session.rpc("set_saved_place", intent),
  ]);
  concurrent.forEach((result) => {
    assert.ifError(result.error);
    assert.equal(result.data?.[0].is_saved, true);
  });
  assert.equal(concurrent.filter((result) => result.data?.[0].was_duplicate).length, 1);
  const saved = await a.session.from("saved_places").select("*");
  assert.ifError(saved.error);
  assert.equal(saved.data?.length, 1);
  assert.equal(saved.data[0].user_id, a.id);
  assert.equal(
    (await b.session.from("saved_places").select("*").eq("user_id", a.id)).data?.length,
    0,
  );
  assert(
    (
      await b.session
        .from("saved_places")
        .insert({ user_id: a.id, place_id: saved.data[0].place_id })
    ).error,
  );
  assert(
    (await client().rpc("set_saved_place", { ...intent, p_operation_id: randomUUID() }))
      .error,
  );
  assert(
    (await a.session.schema("private").from("saved_place_operations").select("*")).error,
  );
  assert(
    (
      await a.session.from("user_place_interactions").insert({
        user_id: a.id,
        place_id: saved.data[0].place_id,
        event_name: "discovery_saved",
        idempotency_key: randomUUID(),
      })
    ).error,
  );
  for (let index = 0; index < 2; index++)
    assert.ifError(
      (
        await a.session.rpc("set_saved_place", {
          ...intent,
          p_saved: false,
          p_operation_id: randomUUID(),
        })
      ).error,
    );
  const retry = await a.session.rpc("set_saved_place", intent);
  assert.ifError(retry.error);
  assert.equal(retry.data?.[0].is_saved, false);
  const events = await a.session
    .from("user_place_interactions")
    .select("event_name")
    .order("occurred_at");
  assert.ifError(events.error);
  assert.deepEqual(
    events.data.map((event) => event.event_name),
    ["discovery_saved", "discovery_unsaved"],
  );
  console.log(
    "Stage 9 real-session integration passed: A/B/anonymous ownership, concurrent retries, no-ops, event parity, stale retry, private ledger.",
  );
} finally {
  for (const id of users) {
    assert.ifError(
      (await admin.from("user_place_interactions").delete().eq("user_id", id)).error,
    );
    assert.ifError((await admin.auth.admin.deleteUser(id)).error);
  }
}
