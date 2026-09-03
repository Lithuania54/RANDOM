import type { ExplorerIdentity } from "@/features/onboarding/explorer-identity";

import styles from "@/features/onboarding/onboarding.module.css";

export function ExplorerDna({ identity }: { identity: ExplorerIdentity }) {
  return (
    <figure
      className={styles.dna}
      data-identity={identity.id}
      aria-labelledby={`dna-${identity.id}`}
    >
      <svg aria-hidden="true" viewBox="0 0 720 260" preserveAspectRatio="none">
        <path
          className={styles.dnaPaperPath}
          d="M-20 225 C120 86 210 278 356 126 S592 32 744 78"
        />
        <path
          className={styles.dnaSignalPath}
          d="M-20 225 C120 86 210 278 356 126 S592 32 744 78"
        />
        <path
          className={styles.dnaEchoPath}
          d="M20 244 C178 116 245 265 388 154 S610 62 742 102"
        />
      </svg>
      <figcaption id={`dna-${identity.id}`}>Explorer DNA: {identity.title}</figcaption>
      <ol>
        {identity.signals.map((signal, index) => (
          <li
            key={signal.trait}
            data-direction={signal.direction}
            style={{ "--signal-index": index } as React.CSSProperties}
          >
            <i aria-hidden="true" />
            <span>{signal.label}</span>
            <small>
              {signal.direction === "leans-toward"
                ? "leans toward"
                : signal.direction === "leans-away"
                  ? "leans away"
                  : "balanced"}
            </small>
          </li>
        ))}
      </ol>
    </figure>
  );
}
