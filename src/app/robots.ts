import type { MetadataRoute } from "next";

import { getSiteUrl } from "@/lib/supabase/config";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/explore", "/discoveries/", "/collections/", "/routes/", "/events/"],
      disallow: [
        "/account/",
        "/api/",
        "/auth/",
        "/contribute/",
        "/design-review/",
        "/forgot-password",
        "/moderate/",
        "/onboarding/",
        "/reset-password",
        "/sign-in",
        "/sign-up",
      ],
    },
    sitemap: `${getSiteUrl()}/sitemap.xml`,
  };
}
