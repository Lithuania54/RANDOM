import "server-only";

import { createSupabaseDiscoveryRpc } from "@/lib/supabase/discovery-rpc";

export function createSupabaseServerDiscoveryRpc() {
  const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey =
    process.env.SUPABASE_PUBLISHABLE_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !publishableKey) {
    throw new Error(
      "SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY are required for the development Supabase repository.",
    );
  }

  return createSupabaseDiscoveryRpc({ url, publishableKey });
}
