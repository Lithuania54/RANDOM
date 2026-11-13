import Image from "next/image";
import type { CSSProperties } from "react";
import type { Discovery } from "@/features/discoveries/discovery";
import styles from "./visual-direction.module.css";
import { V2TextShimmer, V2Zephyr } from "./v2-motion";

export function V2CitySearching({
  active,
  discoveries,
}: {
  active: boolean;
  discoveries: readonly Discovery[];
}) {
  const records = discoveries.filter((place) => place.media?.exactPlace).slice(0, 5);
  return (
    <div
      className={styles.citySearching}
      data-active={active}
      aria-hidden={!active}
      inert={!active}
    >
      <V2Zephyr />
      <div className={styles.loadingTitle}>
        <span>ŽVAIGŽDŪNAS · VILNIUS</span>
        <p role="status">
          <V2TextShimmer>Ruošiame miestą.</V2TextShimmer>
        </p>
        <small>Placing real stories at their coordinates</small>
      </div>
      <div className={styles.loadingCardStack} aria-hidden="true">
        {records.map((place, index) => (
          <figure key={place.id} style={{ "--card-index": index } as CSSProperties}>
            <Image
              src={place.media!.src}
              alt=""
              fill
              sizes="(max-width:760px) 68vw, 360px"
              loading="eager"
            />
            <figcaption>
              <span>{String(index + 1).padStart(2, "0")}</span>
              <strong>{place.name}</strong>
            </figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}
