import type { NextRequest } from "next/server";

import { refreshSupabaseSession } from "@/lib/supabase/proxy";

export async function proxy(request: NextRequest) {
  return refreshSupabaseSession(request);
}

export const config = {
  matcher: [
    "/explore/:path*",
    "/discoveries/:path*",
    "/collections/:path*",
    "/routes/:path*",
    "/events/:path*",
    "/account/:path*",
    "/onboarding/:path*",
    "/contribute/:path*",
    "/moderate/:path*",
    "/sign-in",
    "/sign-up",
    "/forgot-password",
    "/reset-password",
    "/auth/:path*",
  ],
};
