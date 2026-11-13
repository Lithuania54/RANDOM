import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { VILNIUS_PROPOSAL_BOUNDS } from "../src/features/community/community-contract";
import {
  phase2TReviewPlaces,
  phase2TReviewStats,
} from "../src/features/design-redesign-v2/phase2t-review-data";
import { V2_LENSES } from "../src/features/design-redesign-v2/prototype-data";
import { rankMockDiscoveries } from "../src/features/recommendations/mock-ranking";

function invariant(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

const hashes = new Map<string, string>();
for (const place of phase2TReviewPlaces) {
  const media = place.media;
  invariant(media?.exactPlace, `${place.name}: exact-place media is required`);
  invariant(media.sourceUrl.startsWith("https://"), `${place.name}: invalid image source`);
  invariant(media.license.trim().length > 0, `${place.name}: image license is missing`);
  invariant(
    place.contentEvidence.identitySourceUrl.startsWith("https://"),
    `${place.name}: invalid identity source`,
  );
  invariant(
    place.activityLabel.trim().split(/\s+/).length <= 4,
    `${place.name}: activity label exceeds four words`,
  );
  invariant(
    place.location.longitude >= VILNIUS_PROPOSAL_BOUNDS.west &&
      place.location.longitude <= VILNIUS_PROPOSAL_BOUNDS.east &&
      place.location.latitude >= VILNIUS_PROPOSAL_BOUNDS.south &&
      place.location.latitude <= VILNIUS_PROPOSAL_BOUNDS.north,
    `${place.name}: coordinate is outside the Stage 10 Vilnius boundary`,
  );

  const assetPath = join(process.cwd(), "public", media.src.replace(/^\//, ""));
  invariant(existsSync(assetPath), `${place.name}: missing local asset ${media.src}`);
  const hash = createHash("sha256").update(readFileSync(assetPath)).digest("hex");
  const duplicate = hashes.get(hash);
  invariant(!duplicate, `${place.name}: duplicate image bytes also used by ${duplicate}`);
  hashes.set(hash, place.name);
}

invariant(phase2TReviewStats.total >= 180, "Expanded review requires at least 180 records");
invariant(
  phase2TReviewStats.uniqueIdentities === phase2TReviewStats.total,
  "Place identities are duplicated",
);
invariant(
  phase2TReviewStats.uniqueImages === phase2TReviewStats.total,
  "Image sources are duplicated",
);

const runtimeByLens = Object.fromEntries(
  V2_LENSES.map((lens) => [
    lens.id,
    rankMockDiscoveries(phase2TReviewPlaces, lens.id, 9).length,
  ]),
);
invariant(
  Object.values(runtimeByLens).every((count) => count === 9),
  "Every lens must resolve nine runtime recommendations",
);

const rankSamples: number[] = [];
for (let iteration = 0; iteration < 100; iteration += 1) {
  for (const lens of V2_LENSES) {
    const started = performance.now();
    rankMockDiscoveries(phase2TReviewPlaces, lens.id, 9);
    rankSamples.push(performance.now() - started);
  }
}
rankSamples.sort((left, right) => left - right);
const percentile = (value: number) =>
  Number(rankSamples[Math.floor((rankSamples.length - 1) * value)].toFixed(3));

console.log(
  JSON.stringify(
    {
      records: phase2TReviewStats.total,
      exactPhotos: phase2TReviewStats.exactPhotos,
      identitySources: phase2TReviewStats.sourceLinked,
      distinctImageSources: phase2TReviewStats.uniqueImages,
      distinctImageFiles: hashes.size,
      candidateCount: phase2TReviewPlaces.length,
      eligibleCount: phase2TReviewPlaces.length,
      runtimeByLens,
      rankRuntimeMs: { median: percentile(0.5), p95: percentile(0.95) },
      bounds: VILNIUS_PROPOSAL_BOUNDS,
    },
    null,
    2,
  ),
);
