"use client";
import Link from "next/link";
import { verifiedVilniusDiscoveries } from "@/data/seed/vilnius-discoveries";
import { DiscoveryVisual } from "@/features/discoveries/discovery-visual";
import { getDiscoveryMedia } from "@/features/discoveries/discovery-media";
import { SaveButton } from "./save-button";
import { saveSignInHref } from "./save-return";
import styles from "./saved-places.module.css";

export function SavedReview() {
  const fallback = verifiedVilniusDiscoveries[0],
    exact = verifiedVilniusDiscoveries[1];
  return (
    <main className={styles.page}>
      <h1>Saved-place review</h1>
      <p>Development-only specimens. Buttons below do not persist account data.</p>
      <div className={styles.actions}>
        {[
          { saved: false, pending: false, retry: false, message: "Unsaved" },
          { saved: true, pending: false, retry: false, message: "Saved" },
          { saved: true, pending: true, retry: false, message: "Pending persistence" },
          {
            saved: false,
            pending: false,
            retry: true,
            message: "Save failed · rolled back",
          },
        ].map((state) => (
          <section key={state.message}>
            <h2>{state.message}</h2>
            <SaveButton state={state} onClick={() => {}} />
          </section>
        ))}
      </div>
      <p>
        <Link href={saveSignInHref("/discoveries/open-gallery")}>
          Anonymous Save auth handoff
        </Link>
      </p>
      <div className={styles.reviewGrid}>
        <section>
          <h2>Exact-place photo</h2>
          <div className={styles.reviewVisual}>
            <DiscoveryVisual discovery={exact} />
          </div>
        </section>
        <section>
          <h2>Context, not this place</h2>
          <div className={styles.reviewVisual}>
            <DiscoveryVisual
              discovery={fallback}
              presentation={{
                kind: "contextual-photo",
                media: {
                  ...getDiscoveryMedia(exact),
                  exactPlace: false,
                  alt: "MO Museum, shown only as a clearly labelled contextual specimen",
                },
              }}
            />
          </div>
        </section>
        <section>
          <h2>Intentional no-photo</h2>
          <div className={styles.reviewVisual}>
            <DiscoveryVisual discovery={fallback} />
          </div>
        </section>
      </div>
      <p>
        <Link href="/design-review/saved-places?view=populated">
          Populated account specimen
        </Link>{" "}
        · <Link href="/design-review/saved-places?view=empty">Empty account specimen</Link>
      </p>
    </main>
  );
}
