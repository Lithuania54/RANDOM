import Image from "next/image";

import { phase2TReviewPlaces, phase2TReviewStats } from "./phase2t-review-data";
import styles from "./design-redesign-v2r.module.css";

export function V2ContentAudit() {
  return (
    <article
      className={styles.contentAuditPage}
      data-audit-count={phase2TReviewStats.total}
    >
      <header>
        <p>Reviewer view · Phase 2T</p>
        <h1>Content audit</h1>
        <dl>
          <div>
            <dt>Records</dt>
            <dd>{phase2TReviewStats.total}</dd>
          </div>
          <div>
            <dt>Exact photos</dt>
            <dd>{phase2TReviewStats.exactPhotos}</dd>
          </div>
          <div>
            <dt>Source-linked</dt>
            <dd>{phase2TReviewStats.sourceLinked}</dd>
          </div>
          <div>
            <dt>Activity labels</dt>
            <dd>{phase2TReviewStats.activityLabeled}</dd>
          </div>
        </dl>
      </header>

      <div className={styles.contentAuditTableWrap}>
        <table>
          <thead>
            <tr>
              <th scope="col">Image</th>
              <th scope="col">Place</th>
              <th scope="col">Activity / category</th>
              <th scope="col">Area</th>
              <th scope="col">Source</th>
              <th scope="col">Image / license</th>
            </tr>
          </thead>
          <tbody>
            {phase2TReviewPlaces.map((place) => (
              <tr key={place.id}>
                <td>
                  <Image
                    src={place.media!.src}
                    alt=""
                    width={72}
                    height={52}
                    sizes="72px"
                  />
                </td>
                <th scope="row">
                  {place.name}
                  <small>{place.id}</small>
                </th>
                <td>
                  {place.activityLabel}
                  <small>{place.category}</small>
                </td>
                <td>{place.neighborhood}</td>
                <td>
                  <a
                    href={place.contentEvidence.identitySourceUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {place.contentEvidence.sourceStatus}
                  </a>
                  <small>{place.contentEvidence.researchBasis}</small>
                </td>
                <td>
                  <a href={place.media!.sourceUrl} target="_blank" rel="noreferrer">
                    {place.contentEvidence.imageStatus}
                  </a>
                  <small>
                    {place.media!.license} · {place.contentEvidence.licenseStatus}
                  </small>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </article>
  );
}
