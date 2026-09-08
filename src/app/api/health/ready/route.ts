import { NextResponse } from "next/server";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getSupabasePublicConfig } from "@/lib/supabase/config";

export const dynamic = "force-dynamic";

function response(status: "ready" | "unavailable", responseStatus: 200 | 503) {
  return NextResponse.json(
    { status },
    { status: responseStatus, headers: { "Cache-Control": "no-store" } },
  );
}

export async function GET() {
  if (!getSupabasePublicConfig()) return response("unavailable", 503);
  try {
    const client = await createSupabaseServerClient();
    const { error } = await client
      .from("trait_definitions")
      .select("id", { count: "exact", head: true })
      .eq("is_active", true);
    if (error) throw error;
    return response("ready", 200);
  } catch {
    console.error("[health] Readiness dependency check failed.");
    return response("unavailable", 503);
  }
}
