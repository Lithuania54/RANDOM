import "server-only";

import { redirect } from "next/navigation";

import type { AccountSummary } from "@/features/auth/auth-contract";
import { getSafeReturnPath } from "@/features/auth/safe-return-path";
import { getSupabasePublicConfig } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function getCurrentAccount(): Promise<AccountSummary | null> {
  if (!getSupabasePublicConfig()) return null;

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getClaims();
  const claims = data?.claims;
  const userId = typeof claims?.sub === "string" ? claims.sub : null;
  if (error || !claims || !userId) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name")
    .eq("id", userId)
    .maybeSingle();

  return {
    id: userId,
    email: typeof claims.email === "string" ? claims.email : null,
    displayName: profile?.display_name ?? "Explorer",
  };
}

export function getSignInHref(returnTo: string): string {
  const safeReturn = getSafeReturnPath(returnTo);
  return `/sign-in?returnTo=${encodeURIComponent(safeReturn)}`;
}

export async function requireCurrentAccount(returnTo: string): Promise<AccountSummary> {
  const account = await getCurrentAccount();
  if (!account) redirect(getSignInHref(returnTo));
  return account;
}
