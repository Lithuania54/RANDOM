import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";

import { createClient } from "@supabase/supabase-js";

import { verifiedVilniusDiscoveries } from "../src/data/seed/vilnius-discoveries";
import { hasApprovedDiscoveryPresentation } from "../src/features/discoveries/discovery-media";
import type { DiscoveryTrait } from "../src/features/discoveries/discovery";
import {
  ONBOARDING_DEFINITION,
  ONBOARDING_VERSION,
} from "../src/features/onboarding/onboarding-definition";
import {
  deriveOnboardingPreferences,
  replaceCurrentAnswer,
  toPersistedPreferenceProjection,
  type OnboardingAnswer,
} from "../src/features/onboarding/preference-derivation";
import { rankDiscoveries } from "../src/features/recommendations/ranker";
import { RANK_VERSION } from "../src/features/recommendations/rank-config";
import type {
  RankCandidate,
  UserPreferenceEvidence,
} from "../src/features/recommendations/ranking-contract";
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

const identities = [
  {
    email: "stage8-ranking-a@test.invalid",
    displayName: "Stage 8 Ranking A",
    password: `A8-${randomBytes(18).toString("base64url")}`,
    answerKey: "a" as const,
  },
  {
    email: "stage8-ranking-b@test.invalid",
    displayName: "Stage 8 Ranking B",
    password: `B8-${randomBytes(18).toString("base64url")}`,
    answerKey: "b" as const,
  },
];

async function removeUsers() {
  const { data, error } = await admin.auth.admin.listUsers({ perPage: 1000 });
  assert.ifError(error);
  for (const user of data.users) {
    if (identities.some((identity) => identity.email === user.email)) {
      const { error: interactionError } = await admin
        .from("user_place_interactions")
        .delete()
        .eq("user_id", user.id);
      assert.ifError(interactionError);
      assert.ifError((await admin.auth.admin.deleteUser(user.id)).error);
    }
  }
}

async function createUser(identity: (typeof identities)[number]) {
  const { data: created, error: createError } = await admin.auth.admin.createUser({
    email: identity.email,
    password: identity.password,
    email_confirm: true,
    user_metadata: { display_name: identity.displayName },
  });
  assert.ifError(createError);
  assert(created.user);
  const client = productClient();
  const { data: signedIn, error: signInError } = await client.auth.signInWithPassword({
    email: identity.email,
    password: identity.password,
  });
  assert.ifError(signInError);
  assert.equal(signedIn.user?.id, created.user.id);
  return { client, id: created.user.id, answerKey: identity.answerKey };
}

type TestUser = Awaited<ReturnType<typeof createUser>>;

async function persistOnboarding(user: TestUser) {
  let answers: OnboardingAnswer[] = [];
  let revision = 0;
  for (const [index, question] of ONBOARDING_DEFINITION.questions.entries()) {
    answers = replaceCurrentAnswer(answers, {
      onboardingVersion: ONBOARDING_VERSION,
      questionId: question.id,
      answerKey: user.answerKey,
    });
    const preferences = deriveOnboardingPreferences(answers);
    const isLast = index === ONBOARDING_DEFINITION.questions.length - 1;
    const nextQuestion = ONBOARDING_DEFINITION.questions[index + 1]?.id ?? "";
    const { data, error } = await user.client.rpc("save_onboarding_answer", {
      p_answer_key: user.answerKey,
      p_current_question_id: nextQuestion,
      p_expected_revision: revision,
      p_onboarding_version: ONBOARDING_VERSION,
      p_operation_id: randomUUID(),
      p_preferences: toPersistedPreferenceProjection(preferences),
      p_question_id: question.id,
      p_state: isLast ? "completed" : "in_progress",
    });
    assert.ifError(error);
    revision = Number(data[0]?.new_revision);
  }
  assert.equal(revision, ONBOARDING_DEFINITION.questions.length);
}

async function loadPreferences(user: TestUser): Promise<UserPreferenceEvidence[]> {
  const [
    { data: rows, error: preferenceError },
    { data: definitions, error: definitionError },
  ] = await Promise.all([
    user.client
      .from("user_preferences")
      .select("trait_id, value, confidence, source, rule_version"),
    user.client.from("trait_definitions").select("id, stable_key"),
  ]);
  assert.ifError(preferenceError);
  assert.ifError(definitionError);
  const stableKeyById = new Map(
    definitions.map((definition) => [definition.id, definition.stable_key]),
  );
  return rows.flatMap((row) => {
    const trait = stableKeyById.get(row.trait_id) as DiscoveryTrait | undefined;
    if (!trait || row.confidence === null || row.source !== "onboarding") return [];
    return [
      {
        trait,
        value: Number(row.value),
        confidence: Number(row.confidence),
        source: "onboarding" as const,
        ruleVersion: row.rule_version,
      },
    ];
  });
}

async function loadCandidates(user: TestUser): Promise<RankCandidate[]> {
  const { data: rows, error } = await user.client.rpc("discoveries_near", {
    p_longitude: 25.2837,
    p_latitude: 54.6848,
    p_radius_m: 15_000,
    p_result_limit: 100,
  });
  assert.ifError(error);
  const fixtureById = new Map(
    verifiedVilniusDiscoveries.map((discovery) => [discovery.id, discovery]),
  );
  return rows.map((row) => {
    const discovery = fixtureById.get(row.id);
    assert(discovery, `Missing accepted fixture ${row.id}`);
    return {
      canonicalId: row.canonical_id,
      discovery,
      distanceMeters: row.distance_m,
      eligibility: {
        displayComplete: hasApprovedDiscoveryPresentation(discovery),
        moderationApproved: true,
        operating: true,
        published: true,
        verified: row.verification_status === "verified",
        withinHardRadius: row.distance_m <= 15_000,
      },
      placeTraits: row.traits.map((trait) => ({
        trait: trait as DiscoveryTrait,
        value: 1,
        confidence: null,
        origin: "curated" as const,
        ruleVersion: "seed-traits-v1",
      })),
      qualityEvidence: {
        editorialComplete: row.editorial_summary.length >= 28,
        exactPlacePhoto: row.photo_exact_place,
        priceContextKnown: row.price_context !== "verify",
        sourceCount:
          Number(Boolean(row.source_url)) + Number(Boolean(row.secondary_source_url)),
      },
      communityEvidence: {
        moderationApproved: true,
        provenanceClass: "curated" as const,
        sourceCount: 2,
        verified: true,
      },
    };
  });
}

function assertDenied(error: { code?: string; message?: string } | null) {
  assert(error, "Anonymous private preference access should be denied");
  assert(
    error.code === "42501" ||
      /permission denied|row-level security/i.test(error.message ?? ""),
  );
}

await removeUsers();
try {
  const [userA, userB] = await Promise.all(identities.map(createUser));
  await Promise.all([persistOnboarding(userA), persistOnboarding(userB)]);
  const [preferencesA, preferencesB, candidates] = await Promise.all([
    loadPreferences(userA),
    loadPreferences(userB),
    loadCandidates(userA),
  ]);
  assert(preferencesA.length > 0 && preferencesB.length > 0);
  const context = {
    lensId: "for-you" as const,
    location: { longitude: 25.2837, latitude: 54.6848 },
    radiusMeters: 15_000,
  };
  const rankA = rankDiscoveries({
    candidates,
    context,
    preferences: preferencesA,
    limit: 8,
  });
  const rankB = rankDiscoveries({
    candidates,
    context,
    preferences: preferencesB,
    limit: 8,
  });
  assert.notDeepEqual(
    rankA.results.slice(0, 4).map((result) => result.discovery.id),
    rankB.results.slice(0, 4).map((result) => result.discovery.id),
  );

  const { data: otherPreferences, error: otherError } = await userB.client
    .from("user_preferences")
    .select("user_id")
    .eq("user_id", userA.id);
  assert.ifError(otherError);
  assert.equal(otherPreferences.length, 0);
  assertDenied((await anon.from("user_preferences").select("user_id")).error);
  assertDenied((await anon.from("profiles").select("id,contributor_status")).error);

  const { error: forgedSettingsError } = await userA.client
    .from("profile_settings")
    .update({ onboarding_state: "completed" })
    .eq("user_id", userA.id);
  assertDenied(forgedSettingsError);
  const { error: forgedPreferenceError } = await userA.client
    .from("user_preferences")
    .insert({
      user_id: userA.id,
      trait_id: "10000000-0000-4000-8000-000000000001",
      value: 1,
      source: "behavior",
    });
  assertDenied(forgedPreferenceError);

  const first = candidates.find((candidate) => candidate.eligibility.displayComplete);
  assert(first);
  const { error: forgedEventError } = await userA.client
    .from("user_place_interactions")
    .insert({
      user_id: userA.id,
      place_id: first.canonicalId,
      event_name: "discovery_impression",
    });
  assertDenied(forgedEventError);
  const eventOperation = `${randomUUID()}:${RANK_VERSION}:for-you:${first.discovery.id}:discovery_impression`;
  const { error: eventError } = await userA.client.rpc("record_recommendation_event", {
    p_operation_id: eventOperation,
    p_event_name: "discovery_impression",
    p_stable_key: first.discovery.id,
    p_session_id: randomUUID(),
    p_lens_key: "for-you",
    p_rank_position: 1,
    p_ranking_version: RANK_VERSION,
    p_exploration: false,
    p_qualitative_match: "strong",
    p_reason_codes: ["curated_evidence"],
  });
  assert.ifError(eventError);
  const { data: crossUserEvents, error: crossUserEventError } = await userB.client
    .from("user_place_interactions")
    .select("id")
    .eq("user_id", userA.id);
  assert.ifError(crossUserEventError);
  assert.equal(crossUserEvents.length, 0);

  console.log(
    `Stage 8 real-session integration passed: ${candidates.length} PostGIS candidates, persisted ${ONBOARDING_VERSION} preferences changed ${rankA.results[0]?.discovery.id} to ${rankB.results[0]?.discovery.id}, owner-only taste/interactions held, and no service role was used for normal ranking reads.`,
  );
} finally {
  await removeUsers();
}
