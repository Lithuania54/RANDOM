import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";

import { createClient } from "@supabase/supabase-js";

import type { Database } from "../../../src/lib/supabase/database.types";

function requiredEnvironment(name: string): string {
  const value = process.env[name];
  assert(value, `${name} is required`);
  return value;
}

const apiUrl = requiredEnvironment("SUPABASE_URL");
const adminKey = requiredEnvironment("SUPABASE_TEST_ADMIN_KEY");
const mailpitUrl = requiredEnvironment("LOCAL_MAILPIT_URL");

export const admin = createClient<Database>(apiUrl, adminKey, {
  auth: {
    autoRefreshToken: false,
    detectSessionInUrl: false,
    persistSession: false,
  },
});

export interface LocalTestIdentity {
  displayName: string;
  email: string;
  password: string;
}

export function makeIdentity(prefix: string): LocalTestIdentity {
  const suffix = `${Date.now()}-${randomBytes(4).toString("hex")}`;
  return {
    displayName: `${prefix} Explorer`,
    email: `${prefix.toLowerCase()}-${suffix}@test.invalid`,
    password: `Vilnius-${randomBytes(12).toString("base64url")}9`,
  };
}

export async function createConfirmedUser(identity: LocalTestIdentity) {
  const { data, error } = await admin.auth.admin.createUser({
    email: identity.email,
    password: identity.password,
    email_confirm: true,
    user_metadata: { display_name: identity.displayName },
  });
  assert.ifError(error);
  assert(data.user);
  return data.user;
}

export async function deleteUserByEmail(email: string) {
  const { data, error } = await admin.auth.admin.listUsers({ perPage: 1000 });
  assert.ifError(error);
  const user = data.users.find((candidate) => candidate.email === email);
  if (!user) return;
  const { error: interactionError } = await admin
    .from("user_place_interactions")
    .delete()
    .eq("user_id", user.id);
  assert.ifError(interactionError);
  const { error: deleteError } = await admin.auth.admin.deleteUser(user.id);
  assert.ifError(deleteError);
}

interface MailpitAddress {
  Address?: string;
}

interface MailpitSummary {
  ID: string;
  Subject?: string;
  To?: MailpitAddress[];
}

interface MailpitList {
  messages?: MailpitSummary[];
}

interface MailpitMessage {
  HTML?: string;
  Subject?: string;
  Text?: string;
}

function unescapeHtml(value: string): string {
  return value.replaceAll("&amp;", "&").replaceAll("&#x3D;", "=");
}

export async function waitForMailLink(
  recipient: string,
  expectedType: "recovery" | "signup",
): Promise<{ link: string; subject: string }> {
  const deadline = Date.now() + 15_000;

  while (Date.now() < deadline) {
    const response = await fetch(`${mailpitUrl}/api/v1/messages?limit=100`);
    assert(response.ok, "Mailpit message list should be available");
    const list = (await response.json()) as MailpitList;
    const summary = list.messages?.find((message) =>
      message.To?.some((address) => address.Address?.toLowerCase() === recipient),
    );

    if (summary) {
      const detailResponse = await fetch(`${mailpitUrl}/api/v1/message/${summary.ID}`);
      assert(detailResponse.ok, "Mailpit message detail should be available");
      const detail = (await detailResponse.json()) as MailpitMessage;
      const body = unescapeHtml(`${detail.HTML ?? ""}\n${detail.Text ?? ""}`);
      const links = body.match(/https?:\/\/[^\s"'<>]+/g) ?? [];
      const link = links.find((candidate) => candidate.includes(`type=${expectedType}`));
      if (link) return { link, subject: detail.Subject ?? summary.Subject ?? "" };
    }

    await new Promise((resolve) => setTimeout(resolve, 250));
  }

  throw new Error(`No ${expectedType} email arrived for the local test recipient.`);
}
