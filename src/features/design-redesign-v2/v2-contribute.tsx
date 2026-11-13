"use client";

import { type FormEvent, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";

import { COMMUNITY_CATEGORIES } from "@/features/community/community-contract";

import styles from "./visual-direction.module.css";
import { type V2PickedLocation, V2LocationPicker } from "./v2-location-picker";
import { V2EditorialMark } from "./v2-editorial-mark";

const chapters = [
  "Place",
  "Type",
  "Location",
  "Story",
  "Images",
  "Evidence",
  "Review",
] as const;

export function V2Contribute() {
  const formRef = useRef<HTMLFormElement>(null);
  const [activeChapter, setActiveChapter] = useState<(typeof chapters)[number]>(
    chapters[0],
  );
  const [complete, setComplete] = useState(false);
  const [location, setLocation] = useState<V2PickedLocation | null>(null);
  const [images, setImages] = useState<File[]>([]);
  const [imageError, setImageError] = useState<string | null>(null);
  const imagePreviews = useMemo(
    () => images.map((file) => ({ file, url: URL.createObjectURL(file) })),
    [images],
  );
  const [draft, setDraft] = useState({
    name: "",
    category: "",
    address: "",
    longitude: "",
    latitude: "",
    description: "",
    evidence: "",
    reason: "",
  });

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const sections = formRef.current?.querySelectorAll<HTMLElement>(
      "[data-contribution-chapter]",
    );
    if (!sections) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        const chapter = visible?.target.getAttribute("data-contribution-chapter");
        if (chapter && chapters.includes(chapter as (typeof chapters)[number])) {
          setActiveChapter(chapter as (typeof chapters)[number]);
        }
      },
      { rootMargin: "-20% 0px -45%", threshold: [0.1, 0.35, 0.6] },
    );
    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  useEffect(
    () => () => imagePreviews.forEach((preview) => URL.revokeObjectURL(preview.url)),
    [imagePreviews],
  );

  function updateDraft(field: keyof typeof draft, value: string) {
    setComplete(false);
    setDraft((current) => ({ ...current, [field]: value }));
  }

  function finish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setComplete(true);
  }

  function chooseImages(files: FileList | null) {
    const next = Array.from(files ?? []);
    if (next.length > 6) {
      setImageError("Choose up to six images.");
      return;
    }
    if (next.some((file) => file.size > 8 * 1024 * 1024)) {
      setImageError("Each image must be smaller than 8 MB.");
      return;
    }
    setImageError(null);
    setComplete(false);
    setImages(next);
  }

  return (
    <article className={styles.contributionPage}>
      <aside className={styles.contributionRail}>
        <div>
          <p>Contribute</p>
          <h2>
            Suggest a <V2EditorialMark variant="overline">place.</V2EditorialMark>
          </h2>
        </div>
        <div className={styles.contributionImage}>
          <Image
            src="/images/editorial-earth/bernardine-garden.jpg"
            alt="A path through Bernardine Garden in Vilnius"
            fill
            loading="eager"
            sizes="(max-width:760px) 70vw, 25vw"
          />
        </div>
        <nav aria-label="Contribution sections">
          {chapters.map((chapter, index) => (
            <a
              href={`#contribution-${chapter.toLowerCase()}`}
              key={chapter}
              data-active={chapter === activeChapter ? "true" : "false"}
            >
              <span>{String(index + 1).padStart(2, "0")}</span> {chapter}
            </a>
          ))}
        </nav>
        <div className={styles.contributionStandard}>
          <p>Nothing publishes without review.</p>
        </div>
      </aside>

      <form ref={formRef} className={styles.contributionStory} onSubmit={finish}>
        <section id="contribution-place" data-contribution-chapter="Place">
          <p className={styles.storyEyebrow}>01 · Place</p>
          <h1>What’s the place called?</h1>
          <label className={styles.storyField}>
            <span>Public place name</span>
            <input
              name="name"
              required
              maxLength={120}
              placeholder="Example: SODAS 2123"
              value={draft.name}
              onChange={(event) => updateDraft("name", event.target.value)}
            />
          </label>
        </section>

        <section id="contribution-type" data-contribution-chapter="Type">
          <p className={styles.storyEyebrow}>02 · Type</p>
          <h2>
            Choose a <V2EditorialMark variant="shadowLine">type.</V2EditorialMark>
          </h2>
          <label className={styles.storyField}>
            <span>Category</span>
            <select
              name="category"
              required
              value={draft.category}
              onChange={(event) => updateDraft("category", event.target.value)}
            >
              <option value="" disabled>
                Choose a category
              </option>
              {COMMUNITY_CATEGORIES.map((category) => (
                <option value={category} key={category}>
                  {category}
                </option>
              ))}
            </select>
          </label>
        </section>

        <section id="contribution-location" data-contribution-chapter="Location">
          <p className={styles.storyEyebrow}>03 · Location</p>
          <h2>Where is it?</h2>
          <label className={styles.storyField}>
            <span>Address or precise location note</span>
            <input
              name="official_address"
              required
              maxLength={200}
              placeholder="Street, number, Vilnius"
              value={draft.address}
              onChange={(event) => updateDraft("address", event.target.value)}
            />
          </label>
          <p className={styles.storyLead}>Choose a building or point, then confirm.</p>
          <input name="longitude" type="hidden" value={draft.longitude} />
          <input name="latitude" type="hidden" value={draft.latitude} />
          <V2LocationPicker
            value={location}
            onChange={(nextLocation) => {
              setComplete(false);
              setLocation(nextLocation);
              setDraft((current) => ({
                ...current,
                longitude: nextLocation.longitude.toFixed(6),
                latitude: nextLocation.latitude.toFixed(6),
              }));
            }}
          />
        </section>

        <section id="contribution-story" data-contribution-chapter="Story">
          <p className={styles.storyEyebrow}>04 · Story</p>
          <h2>Describe the place.</h2>
          <label className={styles.storyField}>
            <span>Factual description</span>
            <textarea
              name="editorial_summary"
              required
              maxLength={600}
              rows={5}
              placeholder="Describe the place without promotional claims."
              value={draft.description}
              onChange={(event) => updateDraft("description", event.target.value)}
            />
          </label>
        </section>

        <section id="contribution-images" data-contribution-chapter="Images">
          <p className={styles.storyEyebrow}>05 · Images</p>
          <h2>Show what makes it real.</h2>
          <p className={styles.storyLead}>
            Add your own clear, recent photographs. They stay in review until the place is
            approved.
          </p>
          <label className={styles.imageDropzone}>
            <input
              name="images"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              required
              onChange={(event) => chooseImages(event.target.files)}
            />
            <span aria-hidden="true">＋</span>
            <strong>Add 1–6 images</strong>
            <small>JPG, PNG or WebP · up to 8 MB each</small>
          </label>
          {imageError ? <p className={styles.imageError}>{imageError}</p> : null}
          {imagePreviews.length ? (
            <ul className={styles.imagePreviewGrid} aria-label="Selected image previews">
              {imagePreviews.map(({ file, url }, index) => (
                <li key={`${file.name}-${file.lastModified}`}>
                  {/* A temporary object URL is required for a local pre-upload preview. */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={url} alt={`Selected upload ${index + 1}: ${file.name}`} />
                  <button
                    type="button"
                    onClick={() =>
                      setImages((current) => current.filter((item) => item !== file))
                    }
                    aria-label={`Remove ${file.name}`}
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </section>

        <section id="contribution-evidence" data-contribution-chapter="Evidence">
          <p className={styles.storyEyebrow}>06 · Evidence</p>
          <h2>Add your sources.</h2>
          <label className={styles.storyField}>
            <span>Evidence URLs · one per line</span>
            <textarea
              name="evidence"
              required
              maxLength={1502}
              rows={5}
              placeholder={
                "https://official-source.example/\nhttps://www.openstreetmap.org/…"
              }
              value={draft.evidence}
              onChange={(event) => updateDraft("evidence", event.target.value)}
            />
          </label>
        </section>

        <section id="contribution-review" data-contribution-chapter="Review">
          <p className={styles.storyEyebrow}>07 · Review</p>
          <h2>Why recommend it?</h2>
          <label className={styles.storyField}>
            <span>Local value and relevance</span>
            <textarea
              name="reason"
              required
              maxLength={1000}
              rows={5}
              placeholder="Explain what makes this useful to a curious visitor."
              value={draft.reason}
              onChange={(event) => updateDraft("reason", event.target.value)}
            />
          </label>
          <div className={styles.contributionFinish}>
            <button type="submit" disabled={!location || images.length === 0}>
              <span>Send for owner review</span>
              <i aria-hidden="true">↗</i>
            </button>
            {complete ? (
              <p role="status">
                Review package prepared: place, map point, description, recommendation and{" "}
                {images.length} image{images.length === 1 ? "" : "s"}. Nothing appears on
                the public map until it is approved.
              </p>
            ) : null}
          </div>
        </section>
      </form>
    </article>
  );
}
