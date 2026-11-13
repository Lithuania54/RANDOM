import Image from "next/image";
import Link from "next/link";

import type { Phase2TReviewPlace } from "./phase2t-review-data";
import { V2_BASE_PATH } from "./prototype-data";
import { V2LocationPreview } from "./v2-location-preview";
import guide from "./city-guide.module.css";

function humanize(value: string): string {
  return value.replaceAll("-", " ");
}

export function V2PlaceDetail({
  discovery,
  next,
}: {
  discovery: Phase2TReviewPlace;
  next: Phase2TReviewPlace;
}) {
  const media = discovery.media!;

  return (
    <article className={guide.placeStory}>
      <div className={guide.storyBack}>
        <Link href={`${V2_BASE_PATH}/vilnius`}>← All places</Link>
        <span>
          {discovery.activityLabel} · {discovery.neighborhood}
        </span>
      </div>

      <header className={guide.storyHero}>
        <div className={guide.storyIdentity}>
          <p className={guide.eyebrow}>A reason to stop</p>
          <h1 className={guide.drawnUnderline}>{discovery.name}</h1>
          <p className={guide.storyLead}>{discovery.editorialSentence}</p>
          <ul className={guide.storyTraits} aria-label="Good for">
            {discovery.traits.slice(0, 4).map((trait) => (
              <li key={trait}>{humanize(trait)}</li>
            ))}
          </ul>
          <Link
            className={guide.primaryAction}
            href={`${V2_BASE_PATH}/explore?selected=${discovery.slug}`}
          >
            Show on the city map <span aria-hidden="true">↗</span>
          </Link>
        </div>

        <figure className={guide.storyVisual}>
          <Image
            src={media.src}
            alt={media.alt}
            fill
            priority
            sizes="(max-width: 760px) 100vw, 64vw"
            style={{ objectPosition: media.objectPosition }}
          />
          <figcaption>
            <span>{discovery.neighborhood}</span>
            <a href={media.sourceUrl} target="_blank" rel="noreferrer">
              Photo: {media.credit} · {media.license} ↗
            </a>
          </figcaption>
        </figure>
      </header>

      <section className={guide.visitSection} aria-labelledby="visit-title">
        <div className={guide.visitIntro}>
          <p className={guide.eyebrow}>Before you go</p>
          <h2 id="visit-title">
            Visit <span className={guide.drawnUnderline}>details.</span>
          </h2>
          <p>
            The pin is evidence-backed. Hours, access, and admission can change, so confirm
            them with the place before setting out.
          </p>
        </div>
        <dl className={guide.visitFacts}>
          <div>
            <dt>Mapped point</dt>
            <dd>{discovery.officialAddress}</dd>
          </div>
          <div>
            <dt>Area</dt>
            <dd>{discovery.neighborhood}</dd>
          </div>
          <div>
            <dt>Best time</dt>
            <dd>{humanize(discovery.timeContext)}</dd>
          </div>
          <div>
            <dt>Price</dt>
            <dd>{humanize(discovery.priceContext)}</dd>
          </div>
        </dl>
        <div className={guide.visitMap}>
          <V2LocationPreview place={discovery} />
        </div>
      </section>

      <section className={guide.communitySection} aria-labelledby="community-title">
        <div>
          <p className={guide.eyebrow}>Local context</p>
          <h2 id="community-title">Community notes</h2>
          <p>
            No published notes yet. The page stays quiet until there is reviewed local
            context worth adding.
          </p>
        </div>
        <nav aria-label="Sources and utilities">
          <a href={discovery.sourceUrl} target="_blank" rel="noreferrer">
            Place source ↗
          </a>
          <a href={discovery.secondarySourceUrl} target="_blank" rel="noreferrer">
            Coordinate source ↗
          </a>
        </nav>
      </section>

      <footer className={guide.nextPlace}>
        <div>
          <p className={guide.eyebrow}>Keep looking</p>
          <h2>Next place</h2>
        </div>
        <Link href={`${V2_BASE_PATH}/place/${next.slug}`}>
          <span className={guide.nextPhoto}>
            <Image
              src={next.media!.src}
              alt=""
              fill
              sizes="(max-width: 760px) 36vw, 240px"
              style={{ objectPosition: next.media!.objectPosition }}
            />
          </span>
          <span>
            <small>
              {next.activityLabel} · {next.neighborhood}
            </small>
            <strong>{next.name}</strong>
          </span>
          <i aria-hidden="true">↗</i>
        </Link>
      </footer>
    </article>
  );
}
