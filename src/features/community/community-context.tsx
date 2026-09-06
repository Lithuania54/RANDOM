import Link from "next/link";

import type { CanonicalCommunityPlace, CommunityPlace } from "./community-contract";
import styles from "./community.module.css";

export function CommunityContext({
  community,
  place,
}: {
  community: CommunityPlace;
  place: CanonicalCommunityPlace;
}) {
  return (
    <section className={styles.context} aria-labelledby="community-context-title">
      <div>
        <p className={styles.eyebrow}>Community context</p>
        <h2 id="community-context-title">Experiences, not editorial verification</h2>
      </div>
      {community.sample_count ? (
        <p>
          {community.sample_count} published{" "}
          {community.sample_count === 1 ? "community review" : "community reviews"}.
          Individual observations are not a consensus.
        </p>
      ) : (
        <p>
          No published community experiences yet. The editorial record above remains the
          source for this place.
        </p>
      )}
      {community.reviews.slice(0, 2).map((review) => (
        <article key={review.id} className={styles.contextReview}>
          <p>
            <strong>Community review</strong> · {review.assessment} · {review.author_name}
          </p>
          {review.body ? <p>{review.body}</p> : null}
          {review.visit_context || review.visited_on ? (
            <p className={styles.reviewMeta}>
              {[review.visit_context, review.visited_on?.slice(0, 7)]
                .filter(Boolean)
                .join(" · ")}
            </p>
          ) : null}
          {Object.entries(review.traits).some(([, value]) => value !== 0) ? (
            <ul className={styles.traitList} aria-label="Personal observations">
              {Object.entries(review.traits)
                .filter(([, value]) => value !== 0)
                .map(([trait, value]) => (
                  <li key={trait}>
                    {trait.replaceAll("-", " ")} ·{" "}
                    {value === 1 ? "more than expected" : "less than expected"}
                  </li>
                ))}
            </ul>
          ) : null}
          {!review.is_owner ? (
            <Link href={`/contribute/report?kind=review&id=${review.id}`}>
              Report this review
            </Link>
          ) : null}
        </article>
      ))}
      <nav aria-label="Community actions for this place" className={styles.inlineActions}>
        <Link href={`/contribute/review/${place.slug}`}>Add your experience</Link>
        <Link href={`/contribute/correction/${place.slug}`}>Suggest a correction</Link>
        <Link href={`/contribute/report?kind=place&id=${place.id}`}>Report an issue</Link>
      </nav>
    </section>
  );
}
