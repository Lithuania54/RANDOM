import Link from "next/link";
import { notFound } from "next/navigation";

import { isLensId, type LensId } from "@/features/discoveries/discovery";
import { getDiscoveryLens } from "@/features/recommendations/lenses";
import { RANK_CONFIG, RANK_VERSION } from "@/features/recommendations/rank-config";
import { runRankingReview } from "@/features/recommendations/recommendation-server";
import {
  getRankingReviewProfile,
  RANKING_REVIEW_PROFILES,
} from "@/features/recommendations/review-profiles";

import styles from "./ranking-review.module.css";

export const dynamic = "force-dynamic";

interface RankingReviewPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function firstValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function RankingReviewPage({ searchParams }: RankingReviewPageProps) {
  if (process.env.NODE_ENV === "production") notFound();
  const params = await searchParams;
  const profile = getRankingReviewProfile(firstValue(params.profile));
  const lensParam = firstValue(params.lens);
  const lensId: LensId = isLensId(lensParam) ? lensParam : "for-you";
  const lens = getDiscoveryLens(lensId);
  const review = await runRankingReview(lensId, profile.preferences);
  const eligibleIds = new Set(review.run.results.map((result) => result.discovery.id));

  return (
    <main
      className={styles.root}
      data-rank-version={RANK_VERSION}
      data-candidate-retrieval-ms={review.run.timings.candidateRetrievalMs}
      data-feature-calculation-ms={review.run.timings.featureCalculationMs}
      data-rerank-ms={review.run.timings.rerankMs}
      data-total-ranking-ms={review.run.timings.totalMs}
    >
      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}>Stage 8 · deterministic product review</p>
          <h1>Recommendation Engine V1</h1>
          <p>
            Does changing the person meaningfully change the Vilnius discovery field? Scores
            below are diagnostics; production Explore shows qualitative reasons only.
          </p>
        </div>
        <dl className={styles.summary}>
          <div>
            <dt>Rank version</dt>
            <dd>{RANK_VERSION}</dd>
          </div>
          <div>
            <dt>Candidate source</dt>
            <dd>{review.source}</dd>
          </div>
          <div>
            <dt>Eligible / retrieved</dt>
            <dd>
              {review.run.eligibleCount} / {review.run.candidateCount}
            </dd>
          </div>
          <div>
            <dt>Retrieval</dt>
            <dd>{review.run.timings.candidateRetrievalMs.toFixed(2)} ms</dd>
          </div>
          <div>
            <dt>Features / rerank</dt>
            <dd>
              {review.run.timings.featureCalculationMs.toFixed(2)} /{" "}
              {review.run.timings.rerankMs.toFixed(2)} ms
            </dd>
          </div>
          <div>
            <dt>Total</dt>
            <dd>{review.run.timings.totalMs.toFixed(2)} ms</dd>
          </div>
        </dl>
      </header>

      <nav className={styles.profileNav} aria-label="Review profile">
        {RANKING_REVIEW_PROFILES.map((candidate) => (
          <Link
            key={candidate.id}
            href={`/design-review/ranking?profile=${candidate.id}&lens=${lensId}`}
            aria-current={candidate.id === profile.id ? "page" : undefined}
          >
            {candidate.label}
          </Link>
        ))}
      </nav>

      <section className={styles.contextGrid}>
        <article>
          <p className={styles.eyebrow}>Selected development profile</p>
          <h2>{profile.label}</h2>
          <p>{profile.summary}</p>
          {profile.preferences.length ? (
            <ul>
              {profile.preferences.map((preference) => (
                <li key={preference.trait}>
                  {preference.trait}: {preference.value > 0 ? "+" : ""}
                  {preference.value.toFixed(2)} at {preference.confidence.toFixed(2)}{" "}
                  confidence
                </li>
              ))}
            </ul>
          ) : (
            <p className={styles.unknown}>Taste match unavailable, not zero.</p>
          )}
        </article>

        <article>
          <p className={styles.eyebrow}>Lens and known context</p>
          <h2>{lens.label}</h2>
          <p>{lens.cue}</p>
          <p>{lens.rankingCue}</p>
          <div className={styles.lensLinks}>
            {(
              ["for-you", "quiet", "strange", "outside", "culture", "tonight"] as const
            ).map((candidateLens) => (
              <Link
                key={candidateLens}
                href={`/design-review/ranking?profile=${profile.id}&lens=${candidateLens}`}
                aria-current={candidateLens === lensId ? "page" : undefined}
              >
                {getDiscoveryLens(candidateLens).label}
              </Link>
            ))}
          </div>
          <p className={styles.unknown}>
            Budget, duration, transport mode, live opening state, and mood are unknown.
          </p>
        </article>
      </section>

      <section className={styles.rankSection}>
        <div className={styles.sectionHeading}>
          <div>
            <p className={styles.eyebrow}>Final ranked field</p>
            <h2>
              {profile.label} · {lens.label}
            </h2>
          </div>
          <p>
            Available weights are renormalized. Reliability remains separate and never falls
            below {RANK_CONFIG.evidence.reliabilityFloor.toFixed(2)}.
          </p>
        </div>

        <ol className={styles.results}>
          {review.run.results.map((result) => (
            <li key={result.discovery.id}>
              <div className={styles.resultLead}>
                <span className={styles.rank}>{String(result.rank).padStart(2, "0")}</span>
                <div>
                  <h3>{result.discovery.name}</h3>
                  <p>
                    {result.discovery.category} · {result.discovery.neighborhood}
                    {result.exploration ? " · exploration slot" : ""}
                  </p>
                </div>
                <div className={styles.score}>
                  <strong>{result.diagnostics.scoreInternal.toFixed(3)}</strong>
                  <span>reliability {result.reliability.toFixed(3)}</span>
                </div>
              </div>
              <ul className={styles.reasons}>
                {result.reasons.map((reason) => (
                  <li key={reason}>{reason}</li>
                ))}
              </ul>
              <div className={styles.factors}>
                {result.diagnostics.factorContributions.map((factor) => (
                  <div key={factor.factor} data-available={factor.available}>
                    <span>{factor.factor.replaceAll("_", " ")}</span>
                    <strong>
                      {factor.available ? factor.normalizedValue?.toFixed(3) : "unknown"}
                    </strong>
                    <small>
                      contribution {factor.weightedContribution.toFixed(3)} · confidence{" "}
                      {factor.evidenceConfidence.toFixed(2)}
                    </small>
                  </div>
                ))}
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className={styles.candidatePool}>
        <div className={styles.sectionHeading}>
          <div>
            <p className={styles.eyebrow}>Bounded PostGIS pool</p>
            <h2>Candidate and hard-eligibility audit</h2>
          </div>
          <p>
            Exact-place media remains a production display gate. The selected eight are the
            ranked semantic field, not the full database.
          </p>
        </div>
        <div className={styles.candidateGrid}>
          {review.candidates.map((candidate) => (
            <article key={candidate.discovery.id}>
              <span>{candidate.discovery.id}</span>
              <h3>{candidate.discovery.name}</h3>
              <p>
                {(candidate.distanceMeters / 1_000).toFixed(1)} km ·{" "}
                {candidate.discovery.category}
              </p>
              <strong>
                {eligibleIds.has(candidate.discovery.id)
                  ? "In final field"
                  : candidate.eligibility.displayComplete
                    ? "Eligible, reranked out"
                    : "Hard-blocked: display evidence"}
              </strong>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
