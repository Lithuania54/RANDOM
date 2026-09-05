import { NextResponse, type NextRequest } from "next/server";
import { cookies } from "next/headers";

import { recoveryLinkFailure } from "@/features/auth/auth-errors";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getSafeReturnPath } from "@/features/auth/safe-return-path";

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
    if (!error) {
      const returnTo = getSafeReturnPath(
        request.cookies.get("discovery-auth-return")?.value,
      );
      // Use the same mutable cookie store as the session exchange so both changes
      // survive Next's final Route Handler cookie merge.
      (await cookies()).set("discovery-auth-return", "", {
        path: "/auth/callback",
        maxAge: 0,
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
      });
      return NextResponse.redirect(new URL(returnTo, request.url));
    }
    const kind = recoveryLinkFailure(error.code ?? null);
    return NextResponse.redirect(new URL(`/auth/error?kind=${kind}`, request.url));
  } catch {
    return NextResponse.redirect(new URL("/auth/error?kind=unexpected", request.url));
  }
}
