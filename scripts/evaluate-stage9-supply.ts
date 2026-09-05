import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { verifiedVilniusDiscoveries } from "../src/data/seed/vilnius-discoveries";
import {
  hasApprovedDiscoveryPresentation,
  MEDIA_POLICY_VERSION,
} from "../src/features/discoveries/discovery-media";
import { rankDiscoveries, isHardEligible } from "../src/features/recommendations/ranker";
import { RANK_VERSION } from "../src/features/recommendations/rank-config";
import { RANKING_REVIEW_PROFILES } from "../src/features/recommendations/review-profiles";
import type { RankCandidate } from "../src/features/recommendations/ranking-contract";
import type { Database } from "../src/lib/supabase/database.types";

const client = createClient<Database>(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_PUBLISHABLE_KEY!,
);
const context = {
  lensId: "for-you" as const,
  location: { longitude: 25.2837, latitude: 54.6848 },
  radiusMeters: 15_000,
};
const { data: rows, error } = await client.rpc("discoveries_near", {
  p_longitude: context.location.longitude,
  p_latitude: context.location.latitude,
  p_radius_m: context.radiusMeters,
  p_result_limit: 100,
});
assert.ifError(error);
assert(rows);
const candidates: RankCandidate[] = rows.map((row) => {
  const discovery = verifiedVilniusDiscoveries.find((item) => item.id === row.id);
  assert(discovery);
  const sourceCount =
    Number(Boolean(row.source_url)) + Number(Boolean(row.secondary_source_url));
  return {
    canonicalId: row.canonical_id,
    discovery,
    distanceMeters: row.distance_m,
    eligibility: {
      published: true,
      verified: row.verification_status === "verified",
      moderationApproved: true,
      operating: true,
      withinHardRadius: row.distance_m <= 15_000,
      displayComplete: hasApprovedDiscoveryPresentation(discovery) && sourceCount === 2,
    },
    placeTraits: discovery.traits.map((trait) => ({
      trait,
      value: 1,
      confidence: null,
      origin: "curated",
      ruleVersion: "seed-traits-v1",
    })),
    qualityEvidence: {
      editorialComplete: row.editorial_summary.length >= 28,
      exactPlacePhoto: row.photo_exact_place,
      priceContextKnown: row.price_context !== "verify",
      sourceCount,
    },
    communityEvidence: {
      verified: true,
      moderationApproved: true,
      provenanceClass: "curated",
      sourceCount,
    },
  };
});
const previous = candidates.map((candidate) => ({
  ...candidate,
  eligibility: {
    ...candidate.eligibility,
    displayComplete:
      candidate.eligibility.displayComplete && candidate.qualityEvidence.exactPlacePhoto,
  },
}));
const eligible = candidates.filter(isHardEligible);
const count = (items: string[]) =>
  Object.fromEntries(
    [...new Set(items)]
      .sort()
      .map((item) => [item, items.filter((value) => value === item).length]),
  );
const report = {
  capturedAt: new Date().toISOString(),
  source: "local PostGIS; publishable anonymous RPC",
  rankVersion: RANK_VERSION,
  mediaPolicyVersion: MEDIA_POLICY_VERSION,
  before: previous.filter(isHardEligible).length,
  after: eligible.length,
  canonicalVerified: rows.length,
  blocked: candidates
    .filter((candidate) => !isHardEligible(candidate))
    .map((candidate) => ({
      id: candidate.discovery.id,
      reasons: Object.entries(candidate.eligibility)
        .filter(([, value]) => !value)
        .map(([key]) => key),
    })),
  media: {
    exact: eligible.filter((candidate) => candidate.qualityEvidence.exactPlacePhoto).length,
    contextual: 0,
    intentionalNoPhoto: eligible.filter(
      (candidate) => !candidate.qualityEvidence.exactPlacePhoto,
    ).length,
  },
  categories: count(eligible.map((candidate) => candidate.discovery.category)),
  traits: count(eligible.flatMap((candidate) => candidate.discovery.traits)),
  profiles: RANKING_REVIEW_PROFILES.map((profile) => {
    const before = rankDiscoveries({
      candidates: previous,
      context,
      preferences: profile.preferences,
      limit: 8,
    }).results.map((result) => result.discovery.slug);
    const after = rankDiscoveries({
      candidates,
      context,
      preferences: profile.preferences,
      limit: 8,
    }).results.map((result) => result.discovery.slug);
    return { profile: profile.id, before, after };
  }),
};
assert.equal(report.before, 8);
assert.equal(report.after, 26);
const evidenceRoot = process.env.STAGE9_EVIDENCE_ROOT ?? "artifacts/stage-9";
mkdirSync(evidenceRoot, { recursive: true });
writeFileSync(
  `${evidenceRoot}/supply-evaluation.json`,
  JSON.stringify(report, null, 2) + "\n",
);
console.log(JSON.stringify(report, null, 2));
