"use client";

import Image from "next/image";
import { useState } from "react";
import type { Discovery } from "./discovery";
import { getDiscoveryPresentation, type DiscoveryPresentation } from "./discovery-media";
import styles from "./discovery-visual.module.css";

export function DiscoveryVisual({
  discovery,
  compact = false,
  eager = !compact,
  presentation,
}: {
  discovery: Discovery;
  compact?: boolean;
  eager?: boolean;
  /** Development specimens can demonstrate explicitly labelled contextual media. */
  presentation?: DiscoveryPresentation;
}) {
  const resolved = presentation ?? getDiscoveryPresentation(discovery);
  const [failedSource, setFailedSource] = useState<string | null>(null);
  const photo =
    resolved.kind !== "intentional-no-photo" && resolved.media.src !== failedSource
      ? resolved.media
      : null;
  return (
    <div
      className={styles.visual}
      data-media-kind={photo ? resolved.kind : "intentional-no-photo"}
      data-compact={compact}
    >
      {photo ? (
        <>
          <Image
            loading={eager ? "eager" : "lazy"}
            src={photo.src}
            alt={compact ? "" : photo.alt}
            fill
            sizes={compact ? "160px" : "(max-width: 760px) 100vw, 42vw"}
            style={{ objectFit: "cover", objectPosition: photo.objectPosition }}
            onError={() => setFailedSource(photo.src)}
          />
          {!compact ? (
            <span className={styles.credit}>
              {resolved.kind === "contextual-photo"
                ? "Context photograph · not this place"
                : "Exact-place photograph"}
              {" · "}
              <a href={photo.sourceUrl} target="_blank" rel="noreferrer">
                {photo.credit}
              </a>{" "}
              · {photo.license}
            </span>
          ) : null}
        </>
      ) : (
        <div className={styles.fieldNote}>
          <span className={styles.overline}>Vilnius / Field note</span>
          <strong>{discovery.category}</strong>
          <span>{discovery.neighborhood}</span>
          {!compact ? (
            <>
              <span className={styles.coordinates}>
                {discovery.location.latitude.toFixed(4)}° N<br />
                {discovery.location.longitude.toFixed(4)}° E
              </span>
              <p>{discovery.officialAddress}</p>
              <small>
                No place photograph{failedSource ? " available" : " published"}. An
                editorial field note.
              </small>
            </>
          ) : null}
        </div>
      )}
    </div>
  );
}
