"use client";

import type { CSSProperties, ReactNode } from "react";

import styles from "./v2-motion.module.css";

export function V2Auralis() {
  return (
    <div className={styles.auralis} aria-hidden="true">
      <span className={styles.auralisOrbOne} />
      <span className={styles.auralisOrbTwo} />
      <span className={styles.auralisOrbThree} />
      <span className={styles.auralisGrain} />
    </div>
  );
}

export function V2TextMorph({ children }: { children: string }) {
  return (
    <span className={styles.textMorph} aria-label={children}>
      {Array.from(children).map((character, index) => (
        <span
          key={`${character}-${index}`}
          aria-hidden="true"
          style={{ "--character-index": index } as CSSProperties}
        >
          {character === " " ? "\u00a0" : character}
        </span>
      ))}
    </span>
  );
}

export function V2TextReveal({ children }: { children: string }) {
  return (
    <span className={styles.textReveal} aria-label={children}>
      {children.split(" ").map((word, index) => (
        <span
          key={`${word}-${index}`}
          aria-hidden="true"
          style={{ "--word-index": index } as CSSProperties}
        >
          {word}
        </span>
      ))}
    </span>
  );
}

export function V2TextShimmer({ children }: { children: ReactNode }) {
  return <span className={styles.textShimmer}>{children}</span>;
}

export function V2Zephyr() {
  const streams = [
    "·  Ž  ·  5  4  °",
    "V  I  L  N  I  U  S",
    "↗  ·  ↘  ·  ↗",
    "N  E  R  I  S",
    "0  1  0  1  1  0",
  ];

  return (
    <div className={styles.zephyr} aria-hidden="true">
      {streams.map((stream, index) => (
        <span key={stream} style={{ "--stream-index": index } as CSSProperties}>
          {stream}
        </span>
      ))}
    </div>
  );
}
