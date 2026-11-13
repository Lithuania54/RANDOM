import Image from "next/image";
import Link from "next/link";

import type { DiscoveryTrait } from "@/features/discoveries/discovery";

import type { Phase2TReviewPlace } from "./phase2t-review-data";
import { getEditorialEdition, V2_BASE_PATH, V2_CATEGORY_FILTERS } from "./prototype-data";
import guide from "./city-guide.module.css";
import { V2EditorialMark } from "./v2-editorial-mark";

export function V2Places({
  discoveries,
  initialCategory,
  initialTrait,
  editorialEdition,
}: {
  discoveries: Phase2TReviewPlace[];
  initialCategory?: string;
  initialTrait?: DiscoveryTrait;
  editorialEdition: boolean;
}) {
  const editionIds = new Set(getEditorialEdition(discoveries).map((place) => place.id));
  const visible = discoveries.filter(
    (place) =>
      (!editorialEdition || editionIds.has(place.id)) &&
      (!initialCategory || place.category === initialCategory) &&
      (!initialTrait || place.traits.includes(initialTrait)),
  );

  return (
    <article className={guide.catalogue} data-place-count={visible.length}>
      <header className={guide.catalogueIntro}>
        <div>
          <p className={guide.eyebrow}>Vilnius · visual place index</p>
          <h1>
            Places worth{" "}
            <span>
              <V2EditorialMark variant="diagonal">your time.</V2EditorialMark>
            </span>
          </h1>
        </div>
        <div className={guide.catalogueDeck}>
          <p>
            Choose by <V2EditorialMark variant="bracket">feeling</V2EditorialMark>, not by a
            star score.{" "}
            <V2EditorialMark variant="offsetUnderline">Every card</V2EditorialMark> tells
            you what the place is, where it sits, and the kind of visit it offers.
          </p>
          <Link className={guide.textAction} href={`${V2_BASE_PATH}/explore`}>
            See them on the <V2EditorialMark variant="shadowLine">map</V2EditorialMark> ↗
          </Link>
        </div>
      </header>

      <nav className={guide.filterBar} aria-label="Filter places by category">
        <Link
          href={`${V2_BASE_PATH}/vilnius`}
          aria-current={
            !initialCategory && !initialTrait && !editorialEdition ? "page" : undefined
          }
        >
          All <span>{discoveries.length}</span>
        </Link>
        {V2_CATEGORY_FILTERS.map((category) => {
          const count = discoveries.filter((place) => place.category === category).length;
          return (
            <Link
              key={category}
              href={`${V2_BASE_PATH}/vilnius?category=${category}`}
              aria-current={initialCategory === category ? "page" : undefined}
            >
              {category} <span>{count}</span>
            </Link>
          );
        })}
      </nav>

      {visible.length ? (
        <ol className={guide.placeGrid} aria-label="Vilnius places">
          {visible.map((place, index) => (
            <li key={place.id} data-featured={index % 9 === 0 ? "true" : undefined}>
              <Link
                className={guide.placeCard}
                href={`${V2_BASE_PATH}/place/${place.slug}`}
              >
                <figure className={guide.placeCardPhoto}>
                  <Image
                    src={place.media!.src}
                    alt={place.media!.alt}
                    fill
                    loading={index < 4 ? "eager" : "lazy"}
                    sizes="(max-width: 760px) 100vw, (max-width: 1100px) 50vw, 34vw"
                    style={{ objectPosition: place.media!.objectPosition }}
                  />
                  <span aria-hidden="true">{String(index + 1).padStart(3, "0")}</span>
                </figure>
                <div className={guide.placeCardCopy}>
                  <p>
                    {place.activityLabel} <span>{place.neighborhood}</span>
                  </p>
                  <h2>{place.name}</h2>
                  <div>
                    <p>{place.editorialSentence}</p>
                    <span className={guide.cardArrow} aria-hidden="true">
                      ↗
                    </span>
                  </div>
                  <ul aria-label="Place qualities">
                    {place.traits.slice(0, 3).map((trait) => (
                      <li key={trait}>{trait.replace("-", " ")}</li>
                    ))}
                  </ul>
                </div>
              </Link>
            </li>
          ))}
        </ol>
      ) : (
        <section className={guide.emptyState}>
          <p className={guide.eyebrow}>No match</p>
          <h2>That combination is too specific.</h2>
          <Link className={guide.primaryAction} href={`${V2_BASE_PATH}/vilnius`}>
            Reset filters
          </Link>
        </section>
      )}
    </article>
  );
}
