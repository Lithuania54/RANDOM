import { NextResponse, type NextRequest } from "next/server";

import { recoveryLinkFailure } from "@/features/auth/auth-errors";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const providerError = request.nextUrl.searchParams.get("error_code");
  if (!code || providerError) {
    const kind = recoveryLinkFailure(providerError);
    return NextResponse.redirect(new URL(`/auth/error?kind=${kind}`, request.url));
  }

  try {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL("/reset-password", request.url));
    const kind = recoveryLinkFailure(error.code ?? null);
    return NextResponse.redirect(new URL(`/auth/error?kind=${kind}`, request.url));
  } catch {
    return NextResponse.redirect(new URL("/auth/error?kind=unexpected", request.url));
  }
}
