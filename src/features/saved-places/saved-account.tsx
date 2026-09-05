"use client";
import Link from "next/link";
import type { Discovery } from "@/features/discoveries/discovery";
import { DiscoveryVisual } from "@/features/discoveries/discovery-visual";
import type { SavedSnapshot } from "./saved-contract";
import { SaveButton } from "./save-button";
import { useSavedPlaces } from "./use-saved-places";
import styles from "./saved-places.module.css";

export function SavedAccount({
  discoveries,
  snapshot,
  specimen = false,
}: {
  discoveries: Discovery[];
  snapshot: SavedSnapshot;
  specimen?: boolean;
}) {
  const saved = useSavedPlaces(snapshot, !specimen);
  const byId = new Map(discoveries.map((discovery) => [discovery.id, discovery]));
  const visibleIds = new Set([
    ...saved.ids,
    ...discoveries
      .filter(
        (discovery) =>
          saved.control(discovery.id).pending || saved.control(discovery.id).retry,
      )
      .map((discovery) => discovery.id),
  ]);
  const visible = [...visibleIds].flatMap((id) => {
    const discovery = byId.get(id);
    return discovery ? [discovery] : [];
  });
  return (
    <main className={styles.page} data-saved-account={snapshot.status}>
      {specimen ? (
        <p>Development specimen · controls are disabled; no account data is written.</p>
      ) : null}
      <nav aria-label="Saved navigation">
        <Link href="/explore">← Explore Vilnius</Link>
        <Link href="/account">Account</Link>
      </nav>
      <header className={styles.heading}>
        <p className={styles.eyebrow}>Your Vilnius field guide</p>
        <h1>Places to return to.</h1>
        <p>A few discoveries, kept for another day.</p>
      </header>
      {snapshot.status === "unavailable" ? (
        <section className={styles.empty} role="alert">
          <h2>Saved places couldn’t load.</h2>
          <p>Your saved places have not been removed.</p>
          <a href="/account/saved">Try again</a>
        </section>
      ) : visible.length ? (
        <ol className={styles.list}>
          {visible.map((discovery, index) => {
            const state = saved.control(discovery.id);
            return (
              <li key={discovery.id} data-saved-place={discovery.slug}>
                <div className={styles.thumbnail}>
                  <DiscoveryVisual discovery={discovery} compact eager={index === 0} />
                </div>
                <div>
                  <p className={styles.eyebrow}>
                    {discovery.neighborhood} / {discovery.category}
                  </p>
                  <h2>
                    <Link href={`/discoveries/${discovery.slug}`}>{discovery.name}</Link>
                  </h2>
                  <p>{discovery.editorialSentence}</p>
                  <div className={styles.actions}>
                    <Link href={`/discoveries/${discovery.slug}`}>Open place ↗</Link>
                    {specimen ? (
                      <span>Saved · specimen</span>
                    ) : (
                      <SaveButton
                        state={state}
                        onClick={() => void saved.toggle(discovery.id, "/account/saved")}
                      />
                    )}
                  </div>
                  <p role="status">{state.message}</p>
                </div>
              </li>
            );
          })}
        </ol>
      ) : (
        <section className={styles.empty} data-saved-empty>
          <h2>Keep a place for later.</h2>
          <p>
            When something in Vilnius catches your eye, open it and select Save. You’ll find
            it here.
          </p>
          <Link href="/explore">Find your next place →</Link>
        </section>
      )}
      <p className={styles.note}>
        Places that are unpublished, removed, or permanently closed are omitted from this
        list.
      </p>
    </main>
  );
}
