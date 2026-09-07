import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { randomBytes, randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

import type { Database, Json } from "../src/lib/supabase/database.types";

const apiUrl = process.env.SUPABASE_URL;
const publishableKey = process.env.SUPABASE_PUBLISHABLE_KEY;
const adminKey = process.env.SUPABASE_TEST_ADMIN_KEY;
assert(apiUrl && publishableKey && adminKey, "Run through with-local-supabase.");
assert(/^https?:\/\/127\.0\.0\.1:\d+$/.test(apiUrl), "Local API URL required.");

const auth = { autoRefreshToken: false, detectSessionInUrl: false, persistSession: false };
const browserClient = () => createClient<Database>(apiUrl!, publishableKey!, { auth });
const admin = createClient<Database>(apiUrl, adminKey, { auth });
const anonymous = browserClient();
const userIds: string[] = [];
const collectionIds: string[] = [];
const routeIds: string[] = [];
const eventIds: string[] = [];

type Client = ReturnType<typeof browserClient>;
type CommandResult = {
  duplicate: boolean;
  id: string;
  revision: number;
  slug: string;
  status: string;
};

function record(value: Json | null): Record<string, Json | undefined> {
  assert(value && typeof value === "object" && !Array.isArray(value));
  return value as Record<string, Json | undefined>;
}

function commandResult(value: Json | null): CommandResult {
  const result = record(value);
  assert.equal(typeof result.id, "string");
  assert.equal(typeof result.slug, "string");
  assert.equal(typeof result.revision, "number");
  assert.equal(typeof result.status, "string");
  assert.equal(typeof result.duplicate, "boolean");
  return result as unknown as CommandResult;
}

async function createUser(label: string) {
  const email = `stage11-${label}-${randomUUID()}@test.invalid`;
  const password = `C11-${randomBytes(18).toString("base64url")}`;
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { display_name: `Stage 11 ${label}` },
  });
  assert.ifError(error);
  assert(data.user);
  userIds.push(data.user.id);
  const client = browserClient();
  assert.ifError((await client.auth.signInWithPassword({ email, password })).error);
  return { client, email, id: data.user.id, password };
}

async function collectionCommand(
  client: Client,
  operationId: string,
  command: string,
  payload: Record<string, Json | undefined>,
) {
  return client.rpc("collection_command", {
    p_operation_id: operationId,
    p_command: command,
    p_payload: payload as Json,
  });
}

async function routeCommand(
  client: Client,
  operationId: string,
  command: string,
  payload: Record<string, Json | undefined>,
) {
  return client.rpc("route_command", {
    p_operation_id: operationId,
    p_command: command,
    p_payload: payload as Json,
  });
}

function distribution(samples: number[]) {
  const sorted = [...samples].sort((left, right) => left - right);
  return {
    medianMs: Number(sorted[Math.floor(sorted.length / 2)].toFixed(2)),
    p95Ms: Number(sorted[Math.ceil(sorted.length * 0.95) - 1].toFixed(2)),
    samples: sorted.length,
  };
}

async function measure(run: () => Promise<unknown>) {
  const samples: number[] = [];
  for (let index = 0; index < 20; index += 1) {
    const started = performance.now();
    await run();
    samples.push(performance.now() - started);
  }
  return distribution(samples);
}

try {
  const [owner, other] = await Promise.all([createUser("Owner"), createUser("Other")]);
  const { data: places, error: placesError } = await owner.client
    .from("places")
    .select("id,stable_key")
    .eq("publication_state", "published")
    .eq("moderation_state", "approved")
    .eq("verification_status", "verified")
    .order("stable_key")
    .limit(3);
  assert.ifError(placesError);
  assert.equal(places.length, 3);

  const createOperation = randomUUID();
  const createPayload = {
    title: "Stage Eleven integration collection",
    description: "An ordered set created through a real caller session.",
    cover_treatment: "atlas",
    visibility: "private",
  };
  const created = await collectionCommand(
    owner.client,
    createOperation,
    "create",
    createPayload,
  );
  assert.ifError(created.error);
  const collection = commandResult(created.data);
  collectionIds.push(collection.id);
  assert.equal(collection.revision, 1);

  const retry = await collectionCommand(
    owner.client,
    createOperation,
    "create",
    createPayload,
  );
  assert.ifError(retry.error);
  assert.equal(commandResult(retry.data).duplicate, true);
  const collision = await collectionCommand(owner.client, createOperation, "create", {
    ...createPayload,
    title: "A different intent",
  });
  assert(collision.error, "An operation ID reused for another intent must fail.");

  let revision = collection.revision;
  for (const place of places) {
    const added = await collectionCommand(owner.client, randomUUID(), "add", {
      collection_id: collection.id,
      expected_revision: revision,
      place_id: place.id,
      note:
        place.stable_key === places[0].stable_key ? "Begin with the quietest stop." : "",
    });
    assert.ifError(added.error);
    revision = commandResult(added.data).revision;
  }
  const duplicatePlace = await collectionCommand(owner.client, randomUUID(), "add", {
    collection_id: collection.id,
    expected_revision: revision,
    place_id: places[0].id,
    note: "Duplicate",
  });
  assert(duplicatePlace.error, "A collection cannot contain a place twice.");

  const reorderedIds = [places[2].id, places[0].id, places[1].id];
  const reordered = await collectionCommand(owner.client, randomUUID(), "reorder", {
    collection_id: collection.id,
    expected_revision: revision,
    place_ids: reorderedIds,
  });
  assert.ifError(reordered.error);
  revision = commandResult(reordered.data).revision;
  const ownedRead = await owner.client.rpc("collection_read", {
    p_view: "detail",
    p_id: collection.id,
  });
  assert.ifError(ownedRead.error);
  assert.deepEqual(
    (record(ownedRead.data).places as Json[]).map((item) => record(item).id),
    reorderedIds,
  );

  assert.equal(
    (await anonymous.rpc("collection_read", { p_view: "detail", p_id: collection.id }))
      .data,
    null,
  );
  assert.equal(
    (await other.client.rpc("collection_read", { p_view: "detail", p_id: collection.id }))
      .data,
    null,
  );
  assert(
    (
      await collectionCommand(other.client, randomUUID(), "metadata", {
        collection_id: collection.id,
        expected_revision: revision,
        title: "Forged owner edit",
        description: "This must not be accepted.",
        cover_treatment: "paper",
        visibility: "public",
      })
    ).error,
  );
  assert(
    (
      await owner.client
        .from("collections")
        .update({ title: "Raw edit" })
        .eq("id", collection.id)
    ).error,
    "Direct member DML must remain denied.",
  );
  assert(
    (await owner.client.schema("private").from("collection_operations").select("owner_id"))
      .error,
    "The private operation ledger must not be readable.",
  );

  const published = await collectionCommand(owner.client, randomUUID(), "metadata", {
    collection_id: collection.id,
    expected_revision: revision,
    title: createPayload.title,
    description: createPayload.description,
    cover_treatment: createPayload.cover_treatment,
    visibility: "public",
  });
  assert.ifError(published.error);
  const publicCollection = await anonymous.rpc("collection_read", {
    p_view: "detail",
    p_slug: collection.slug,
  });
  assert.ifError(publicCollection.error);
  assert.equal((record(publicCollection.data).places as Json[]).length, 3);
  assert.equal(record(publicCollection.data).is_owner, false);
  assert.equal("owner_id" in record(publicCollection.data), false);

  const routeCreate = await routeCommand(owner.client, randomUUID(), "create", {
    title: "Stage Eleven private route",
    summary: "A private authored route that proves ordered canonical and geographic stops.",
    mode: "walk",
  });
  assert.ifError(routeCreate.error);
  const route = commandResult(routeCreate.data);
  routeIds.push(route.id);
  let routeRevision = route.revision;
  const linkedPoint = await routeCommand(owner.client, randomUUID(), "point_add", {
    route_id: route.id,
    expected_revision: routeRevision,
    place_id: places[0].id,
    stop_note: "Canonical place authority.",
    dwell_minutes: 20,
  });
  assert.ifError(linkedPoint.error);
  routeRevision = commandResult(linkedPoint.data).revision;
  const geographicPoint = await routeCommand(owner.client, randomUUID(), "point_add", {
    route_id: route.id,
    expected_revision: routeRevision,
    longitude: 25.29,
    latitude: 54.69,
    label: "A geographic story beat",
    stop_note: "No canonical place is claimed here.",
    dwell_minutes: 0,
  });
  assert.ifError(geographicPoint.error);
  routeRevision = commandResult(geographicPoint.data).revision;
  const pathOperation = randomUUID();
  const pathPayload = {
    route_id: route.id,
    expected_revision: routeRevision,
    path_coordinates: [
      [25.28, 54.68],
      [25.29, 54.69],
    ],
  };
  const path = await routeCommand(owner.client, pathOperation, "path", pathPayload);
  assert.ifError(path.error);
  assert.equal(commandResult(path.data).revision, routeRevision + 1);
  const pathRetry = await routeCommand(owner.client, pathOperation, "path", pathPayload);
  assert.ifError(pathRetry.error);
  assert.equal(commandResult(pathRetry.data).duplicate, true);
  assert(
    (
      await routeCommand(owner.client, randomUUID(), "path", {
        route_id: route.id,
        expected_revision: routeRevision + 1,
        path_coordinates: [
          [24.2, 54.7],
          [25.29, 54.69],
        ],
      })
    ).error,
  );

  const routeRead = await owner.client.rpc("route_read", { p_id: route.id });
  assert.ifError(routeRead.error);
  assert.equal(record(routeRead.data).path_semantics, "authored_path");
  assert.deepEqual(
    (record(routeRead.data).points as Json[]).map((point) => record(point).position),
    [0, 1],
  );
  assert.equal((await other.client.rpc("route_read", { p_id: route.id })).data, null);
  assert.equal((await anonymous.rpc("route_read", { p_id: route.id })).data, null);
  assert(
    (
      await other.client.from("route_points").insert({
        route_id: route.id,
        position: 2,
        place_id: places[1].id,
      })
    ).error,
  );
  const publicRoute = await anonymous.rpc("route_read", {
    p_slug: "four-versions-of-vilnius",
  });
  assert.ifError(publicRoute.error);
  assert.equal(record(publicRoute.data).path_semantics, "story_connector");
  assert.equal((record(publicRoute.data).points as Json[]).length, 4);

  const eventId = randomUUID();
  eventIds.push(eventId);
  const eventInsert = await admin.from("events").insert({
    id: eventId,
    slug: `stage11-integration-${eventId.slice(0, 8)}`,
    title: "Stage Eleven linked-place event",
    summary:
      "A controlled integration event used to prove publication and linked-place visibility.",
    starts_at: "2026-10-25T00:30:00.000Z",
    ends_at: "2026-10-25T02:30:00.000Z",
    time_zone: "Europe/Vilnius",
    place_id: places[0].id,
    source_kind: "external",
    source_provider: "Integration source",
    source_event_id: `integration-${eventId}`,
    source_url: "https://example.org/stage11-event",
    source_observed_at: "2026-09-07T00:00:00.000Z",
    publication_state: "draft",
    moderation_state: "pending",
  });
  assert.ifError(eventInsert.error);
  assert.equal(
    (await anonymous.from("events").select("id").eq("id", eventId)).data?.length,
    0,
  );
  assert.ifError(
    (
      await admin
        .from("events")
        .update({
          moderation_state: "approved",
          publication_state: "published",
          published_at: "2026-09-07T00:00:00.000Z",
        })
        .eq("id", eventId)
    ).error,
  );
  assert.equal(
    (await anonymous.from("events").select("id").eq("id", eventId)).data?.length,
    1,
  );
  const maliciousEvent = await admin.from("events").insert({
    slug: `unsafe-stage11-${randomUUID().slice(0, 8)}`,
    title: "Unsafe event URL",
    summary:
      "A controlled invalid record that must be rejected by database provenance validation.",
    starts_at: "2026-10-25T00:30:00.000Z",
    ends_at: "2026-10-25T02:30:00.000Z",
    time_zone: "Europe/Vilnius",
    place_id: places[0].id,
    source_kind: "editorial",
    source_url: "https://user:password@example.org/event",
    source_observed_at: "2026-09-07T00:00:00.000Z",
  });
  assert(maliciousEvent.error);

  const performanceEvidence = {
    capturedAt: new Date().toISOString(),
    corpus: "local seeded corpus; not deployment-scale evidence",
    queryShape: {
      collection: "one collection_read RPC including ordered children",
      event: "one RLS-scoped select",
      route: "one route_read RPC including ordered points",
    },
    results: {
      collection: await measure(async () => {
        const result = await anonymous.rpc("collection_read", {
          p_view: "detail",
          p_slug: "four-versions-of-vilnius-collection",
        });
        assert.ifError(result.error);
      }),
      route: await measure(async () => {
        const result = await anonymous.rpc("route_read", {
          p_slug: "four-versions-of-vilnius",
        });
        assert.ifError(result.error);
      }),
      event: await measure(async () => {
        const result = await anonymous
          .from("events")
          .select("id,slug,starts_at,ends_at,time_zone,source_url")
          .eq("slug", "swedbank-vilnius-marathon-2026")
          .maybeSingle();
        assert.ifError(result.error);
      }),
    },
  };
  await mkdir("artifacts/stage-11", { recursive: true });
  await writeFile(
    "artifacts/stage-11/performance.json",
    `${JSON.stringify(performanceEvidence, null, 2)}\n`,
    "utf8",
  );
  console.log("Stage 11 collections/routes/events real-session integration passed.");
  console.log(JSON.stringify(performanceEvidence.results));
} finally {
  if (eventIds.length)
    assert.ifError((await admin.from("events").delete().in("id", eventIds)).error);
  if (routeIds.length)
    assert.ifError((await admin.from("routes").delete().in("id", routeIds)).error);
  if (collectionIds.length)
    assert.ifError(
      (await admin.from("collections").delete().in("id", collectionIds)).error,
    );
  for (const id of userIds) assert.ifError((await admin.auth.admin.deleteUser(id)).error);
}
