import type { MetadataRoute } from "next";

import { verifiedVilniusDiscoveries } from "@/data/seed/vilnius-discoveries";
import { getSiteUrl } from "@/lib/supabase/config";

export default function sitemap(): MetadataRoute.Sitemap {
  const site = getSiteUrl();
  return [
    { url: `${site}/explore`, changeFrequency: "weekly", priority: 1 },
    ...verifiedVilniusDiscoveries.map((place) => ({
      url: `${site}/discoveries/${place.slug}`,
      lastModified: place.verifiedAt ?? undefined,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
    {
      url: `${site}/collections/four-versions-of-vilnius-collection`,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    },
    {
      url: `${site}/routes/four-versions-of-vilnius`,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    },
    {
      url: `${site}/events/swedbank-vilnius-marathon-2026`,
      lastModified: "2026-09-06",
      changeFrequency: "daily" as const,
      priority: 0.6,
    },
  ];
}
