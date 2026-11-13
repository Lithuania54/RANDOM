import type { ReactNode } from "react";

import styles from "./design-redesign-v2r.module.css";

export type EditorialMarkVariant =
  | "crossSoft"
  | "underlineWave"
  | "doubleUnderline"
  | "highlight"
  | "overline"
  | "diagonal"
  | "circle"
  | "bracket"
  | "offsetUnderline"
  | "strikeDots"
  | "corner"
  | "shadowLine"
  | "shortUnderline"
  | "crossDouble"
  | "halo";

const variantClass: Record<EditorialMarkVariant, string> = {
  bracket: styles.markBracket,
  circle: styles.markCircle,
  corner: styles.markCorner,
  crossDouble: styles.markCrossDouble,
  crossSoft: styles.markCrossSoft,
  diagonal: styles.markDiagonal,
  doubleUnderline: styles.markDoubleUnderline,
  halo: styles.markHalo,
  highlight: styles.markHighlight,
  offsetUnderline: styles.markOffsetUnderline,
  overline: styles.markOverline,
  shadowLine: styles.markShadowLine,
  shortUnderline: styles.markShortUnderline,
  strikeDots: styles.markStrikeDots,
  underlineWave: styles.markUnderlineWave,
};

export function V2EditorialMark({
  children,
  variant,
}: {
  children: ReactNode;
  variant: EditorialMarkVariant;
}) {
  return (
    <span
      className={`${styles.editorialMark} ${variantClass[variant]}`}
      data-editorial-mark={variant}
    >
      <span>{children}</span>
    </span>
  );
}
