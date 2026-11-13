"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

import type { Phase2TReviewPlace } from "./phase2t-review-data";
import { V2_BASE_PATH } from "./prototype-data";
import guide from "./city-guide.module.css";
import { V2EditorialMark } from "./v2-editorial-mark";
import { V2Auralis, V2TextMorph, V2TextReveal } from "./v2-motion";

export function V2Home({ discoveries }: { discoveries: Phase2TReviewPlace[] }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const active = discoveries[activeIndex] ?? discoveries[0];

  if (!active) return null;

  return (
    <article className={guide.landing}>
      <V2Auralis />
      <section className={guide.landingHero}>
        <div className={guide.landingCopy}>
          <p className={guide.eyebrow}>Vilnius · 54°41′ N</p>
          <h1 className={guide.identityTitle}>
            <V2TextMorph>Žvaigždūnas</V2TextMorph>
          </h1>
          <p className={guide.identityMeaning}>
            A person guided by stars, instinct and the city.
          </p>
          <blockquote className={guide.coreMotto}>
            <V2TextReveal>Ne visi, kurie klajoja, yra pasiklydę.</V2TextReveal>
          </blockquote>
          <p className={guide.landingSummary}>
            A visual field guide to{" "}
            <V2EditorialMark variant="highlight">unusual kitchens</V2EditorialMark>, hidden
            viewpoints and places with a real reason to stop.
          </p>
          <div className={guide.heroActions}>
            <Link className={guide.primaryAction} href={`${V2_BASE_PATH}/explore`}>
              Follow the city <span aria-hidden="true">↗</span>
            </Link>
            <Link className={guide.textAction} href={`${V2_BASE_PATH}/vilnius`}>
              Browse every place <span aria-hidden="true">→</span>
            </Link>
          </div>
          <nav className={guide.quickLinks} aria-label="Browse by mood">
            <span>Start with</span>
            <Link href={`${V2_BASE_PATH}/vilnius?trait=quiet`}>
              <V2EditorialMark variant="shortUnderline">Quiet</V2EditorialMark>
            </Link>
            <Link href={`${V2_BASE_PATH}/vilnius?category=art`}>
              <V2EditorialMark variant="overline">Art</V2EditorialMark>
            </Link>
            <Link href={`${V2_BASE_PATH}/vilnius?trait=outdoor`}>
              <V2EditorialMark variant="strikeDots">Outside</V2EditorialMark>
            </Link>
            <Link href={`${V2_BASE_PATH}/events`}>This week</Link>
          </nav>
        </div>

        <Link
          className={guide.heroPlace}
          href={`${V2_BASE_PATH}/place/${active.slug}`}
          aria-label={`Open ${active.name}`}
        >
          <Image
            key={active.id}
            src={active.media!.src}
            alt={active.media!.alt}
            fill
            priority
            sizes="(max-width: 760px) 100vw, 58vw"
            style={{ objectPosition: active.media!.objectPosition }}
          />
          <span className={guide.heroNumber} aria-hidden="true">
            {String(activeIndex + 1).padStart(2, "0")}
          </span>
          <span className={guide.heroEvidence}>
            Exact place photograph · mapped in Vilnius
          </span>
          <span className={guide.heroPlaceCopy}>
            <small>
              {active.activityLabel} · {active.neighborhood}
            </small>
            <strong>{active.name}</strong>
            <span>{active.editorialSentence}</span>
            <i>See why it is worth a visit ↗</i>
          </span>
        </Link>
      </section>

      <section className={guide.editorsRail} aria-labelledby="editors-picks-title">
        <header>
          <div>
            <p className={guide.eyebrow}>A short first list</p>
            <h2 id="editors-picks-title">
              Five places that{" "}
              <V2EditorialMark variant="doubleUnderline">look worth it</V2EditorialMark>
            </h2>
          </div>
          <Link href={`${V2_BASE_PATH}/vilnius`}>See all places ↗</Link>
        </header>
        <ol>
          {discoveries.map((place, index) => (
            <li key={place.id}>
              <Link
                className={guide.editorPick}
                href={`${V2_BASE_PATH}/place/${place.slug}`}
                data-active={index === activeIndex}
                onPointerEnter={() => setActiveIndex(index)}
                onFocus={() => setActiveIndex(index)}
              >
                <span className={guide.editorPickPhoto}>
                  <Image
                    src={place.media!.src}
                    alt=""
                    fill
                    loading={index < 2 ? "eager" : "lazy"}
                    sizes="(max-width: 760px) 76vw, 20vw"
                    style={{ objectPosition: place.media!.objectPosition }}
                  />
                </span>
                <small>{place.activityLabel}</small>
                <strong>{place.name}</strong>
                <span>{place.editorialSentence}</span>
              </Link>
            </li>
          ))}
        </ol>
      </section>
    </article>
  );
}
