"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { type ReactNode, useRef, useState } from "react";

import styles from "./design-redesign-v2r.module.css";
import visual from "./visual-direction.module.css";
import studio from "./studio.module.css";
import refinement from "./visual-refinement.module.css";
import guide from "./city-guide.module.css";
import { V2_BASE_PATH, V2_CHAPTERS } from "./prototype-data";

function chapterIsActive(pathname: string, href: string): boolean {
  return pathname === href;
}

export function V2Shell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const returnFocusRef = useRef<HTMLButtonElement | null>(null);
  const [panelOpen, setPanelOpen] = useState(false);
  const isMap = pathname === `${V2_BASE_PATH}/explore`;
  const isHome = pathname === V2_BASE_PATH;

  function closePanel() {
    dialogRef.current?.close();
    setPanelOpen(false);
    requestAnimationFrame(() => returnFocusRef.current?.focus());
  }

  function openPanel(trigger: HTMLButtonElement) {
    returnFocusRef.current = trigger;
    dialogRef.current?.showModal();
    setPanelOpen(true);
  }

  return (
    <div
      className={`${styles.prototype} ${visual.system} ${studio.studio} ${refinement.system} ${guide.guide}`}
      data-home={isHome ? "true" : "false"}
      data-map={isMap ? "true" : "false"}
    >
      <a className={styles.skipLink} href="#v2-main">
        Skip to content
      </a>
      <header
        className={`${styles.globalHeader} ${guide.header}`}
        data-compact={isHome ? "false" : "true"}
      >
        <Link className={`${styles.globalBrand} ${guide.brand}`} href={V2_BASE_PATH}>
          ŽVAIGŽDŪNAS <span>Vilnius guide</span>
        </Link>
        <nav
          className={`${styles.desktopNav} ${guide.primaryNav}`}
          aria-label="Primary navigation"
        >
          {V2_CHAPTERS.map((chapter) => (
            <Link
              href={chapter.href}
              key={`${chapter.number}-${chapter.label}`}
              aria-current={chapterIsActive(pathname, chapter.href) ? "page" : undefined}
            >
              <span className={styles.navLabel}>{chapter.label}</span>
            </Link>
          ))}
        </nav>
        <div className={`${styles.headerActions} ${guide.headerActions}`}>
          <Link className={styles.eyesLogin} href={`${V2_BASE_PATH}/auth/sign-in`}>
            <span className={styles.eyesPair} aria-hidden="true">
              <i />
              <i />
            </span>
            Sign in
          </Link>
          <button
            type="button"
            className={styles.menuButton}
            onClick={(event) => openPanel(event.currentTarget)}
            aria-haspopup="dialog"
            aria-expanded={panelOpen}
          >
            Menu
          </button>
        </div>
      </header>

      <dialog
        ref={dialogRef}
        className={`${styles.menuDialog} ${styles.simpleMenu}`}
        aria-labelledby="v2-menu-title"
        onKeyDown={(event) => {
          if (event.key !== "Escape") return;
          event.preventDefault();
          event.stopPropagation();
          closePanel();
        }}
        onCancel={(event) => {
          event.preventDefault();
          closePanel();
        }}
      >
        <div className={styles.simpleMenuBody}>
          <div className={styles.menuTopline}>
            <span>Žvaigždūnas · Vilnius</span>
            <button type="button" onClick={closePanel} aria-label="Close panel">
              Close ✕
            </button>
          </div>

          <div className={styles.simpleMenuNavigation}>
            <div className={styles.kineticMenuIntro}>
              <p>54°41′ N · 25°17′ E</p>
              <h2 id="v2-menu-title">Choose your way in.</h2>
            </div>
            <nav aria-label="City sections">
              {V2_CHAPTERS.map((chapter) => (
                <Link
                  href={chapter.href}
                  key={`${chapter.number}-${chapter.label}`}
                  onClick={closePanel}
                  aria-current={
                    chapterIsActive(pathname, chapter.href) ? "page" : undefined
                  }
                >
                  <span>{chapter.number}</span>
                  <strong>{chapter.label}</strong>
                  <i aria-hidden="true">↗</i>
                </Link>
              ))}
            </nav>
            <nav aria-label="Account links">
              <Link href="/account/saved" onClick={closePanel}>
                Saved places
              </Link>
              <Link href={`${V2_BASE_PATH}/auth/sign-in`} onClick={closePanel}>
                Sign in
              </Link>
            </nav>
          </div>
        </div>
      </dialog>

      <main id="v2-main" className={`${styles.prototypeMain} ${guide.main}`} tabIndex={-1}>
        {children}
      </main>
    </div>
  );
}
