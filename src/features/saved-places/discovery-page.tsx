"use client";
import Link from "next/link";
import type { ReactNode } from "react";
import type { Discovery } from "@/features/discoveries/discovery";
import { DiscoveryVisual } from "@/features/discoveries/discovery-visual";
import type { SavedSnapshot } from "./saved-contract";
import { SaveButton } from "./save-button";
import { useSavedPlaces } from "./use-saved-places";
import styles from "./saved-places.module.css";

export function DiscoveryPage({
  discovery,
  snapshot,
  authenticated,
  saveReady = false,
  children,
}: {
  discovery: Discovery;
  snapshot: SavedSnapshot;
  authenticated: boolean;
  saveReady?: boolean;
  children?: ReactNode;
}) {
  const saved = useSavedPlaces(snapshot, authenticated);
  const state = saved.control(discovery.id);
  return (
    <main className={styles.page} data-discovery-page={discovery.slug}>
      <nav aria-label="Discovery navigation">
        <Link href={`/explore?selected=${discovery.slug}`}>← Explore this place</Link>
        <Link href="/account/saved">Saved places</Link>
      </nav>
      <article className={styles.detail}>
        <div className={styles.hero}>
          <DiscoveryVisual discovery={discovery} />
        </div>
        <div className={styles.copy}>
          <p className={styles.eyebrow}>
            {discovery.neighborhood} / {discovery.category}
          </p>
          <h1>{discovery.name}</h1>
          <p className={styles.summary}>{discovery.editorialSentence}</p>
          <ul className={styles.traits} aria-label="Editorial place traits">
            {discovery.traits.map((trait) => (
              <li key={trait}>{trait.replaceAll("-", " ")}</li>
            ))}
          </ul>
          <dl className={styles.facts}>
            <div>
              <dt>Address</dt>
              <dd>{discovery.officialAddress}</dd>
            </div>
            <div>
              <dt>Price context</dt>
              <dd>{discovery.priceContext}</dd>
            </div>
            <div>
              <dt>Time context</dt>
              <dd>{discovery.timeContext} · check the source for current opening times</dd>
            </div>
            <div>
              <dt>Provenance</dt>
              <dd>Curated Vilnius record · verified {discovery.verifiedAt}</dd>
            </div>
          </dl>
          <div className={styles.actions}>
            <SaveButton
              state={state}
              onClick={() =>
                void saved.toggle(discovery.id, `/discoveries/${discovery.slug}`)
              }
            />
            <a href={discovery.sourceUrl} target="_blank" rel="noreferrer">
              Verified source ↗
            </a>
            <a href={discovery.secondarySourceUrl} target="_blank" rel="noreferrer">
              Location source ↗
            </a>
          </div>
          <p role="status">
            {state.message ||
              (saveReady
                ? "You’re back at your place. Select Save to keep it in your account."
                : "")}
          </p>
        </div>
      </article>
      {children}
    </main>
  );
}
