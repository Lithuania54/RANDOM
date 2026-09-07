"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { runCollectionAction } from "./collection-actions";
import {
  COLLECTION_COVER_TREATMENTS,
  COLLECTION_VISIBILITIES,
  type CollectionActionResult,
  type CollectionCommand,
  type CollectionCoverTreatment,
  type CollectionRequest,
  type CollectionSummary,
  type CollectionView,
  type CollectionVisibility,
  type SelectableCanonicalPlace,
} from "./collection-contract";
import styles from "./collections.module.css";

const emptyResult: CollectionActionResult | null = null;

function useCollectionMutation() {
  const router = useRouter();
  const retry = useRef<CollectionRequest | null>(null);
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<CollectionActionResult | null>(emptyResult);

  async function submit(command: CollectionCommand, operationId = crypto.randomUUID()) {
    if (pending) return;
    setPending(true);
    const request = { ...command, operationId } as CollectionRequest;
    const next = await runCollectionAction(request);
    setPending(false);
    setResult(next);
    if (next.status === "success") {
      retry.current = null;
      router.refresh();
    } else {
      retry.current = request;
    }
    return next;
  }

  async function retryLast() {
    if (retry.current) await submit(retry.current, retry.current.operationId);
  }

  return { pending, result, submit, retryLast };
}

function ActionStatus({
  result,
  onRetry,
}: {
  result: CollectionActionResult | null;
  onRetry: () => void;
}) {
  if (!result) return <p className={styles.status} role="status" />;
  if (result.status === "success")
    return (
      <p className={styles.status} role="status">
        Collection updated.
      </p>
    );
  return (
    <p className={`${styles.status} ${styles.error}`} role="alert">
      {result.message}{" "}
      {result.code === "unavailable" ? (
        <button type="button" className={styles.inlineButton} onClick={onRetry}>
          Retry safely
        </button>
      ) : null}
    </p>
  );
}

function MetadataFields({ collection }: { collection?: CollectionView }) {
  return (
    <>
      <label>
        Title
        <input
          name="title"
          required
          minLength={2}
          maxLength={140}
          defaultValue={collection?.title ?? ""}
        />
      </label>
      <label>
        Description
        <textarea
          name="description"
          maxLength={1000}
          defaultValue={collection?.description ?? ""}
        />
      </label>
      <div className={styles.fieldRow}>
        <label>
          Cover treatment
          <select
            name="coverTreatment"
            defaultValue={collection?.coverTreatment ?? "paper"}
          >
            {COLLECTION_COVER_TREATMENTS.map((treatment) => (
              <option key={treatment} value={treatment}>
                {treatment[0].toUpperCase() + treatment.slice(1)}
              </option>
            ))}
          </select>
        </label>
        <label>
          Visibility
          <select name="visibility" defaultValue={collection?.visibility ?? "private"}>
            {COLLECTION_VISIBILITIES.map((visibility) => (
              <option key={visibility} value={visibility}>
                {visibility === "public" ? "Public" : "Private"}
              </option>
            ))}
          </select>
        </label>
      </div>
    </>
  );
}

function metadataFrom(form: HTMLFormElement) {
  const data = new FormData(form);
  return {
    title: String(data.get("title") ?? "").trim(),
    description: String(data.get("description") ?? "").trim(),
    coverTreatment: String(
      data.get("coverTreatment") ?? "paper",
    ) as CollectionCoverTreatment,
    visibility: String(data.get("visibility") ?? "private") as CollectionVisibility,
  } as const;
}

export function AccountCollections({ collections }: { collections: CollectionSummary[] }) {
  const mutation = useCollectionMutation();
  const router = useRouter();
  return (
    <main className={styles.page} data-collections-account>
      <nav className={styles.nav} aria-label="Collections navigation">
        <Link href="/explore">← Explore Vilnius</Link>
        <Link href="/account">Account</Link>
      </nav>
      <header className={styles.header}>
        <p className={styles.eyebrow}>Your field notes</p>
        <h1>Collections</h1>
        <p>Keep an ordered set of real Vilnius places. Saved places remain separate.</p>
      </header>
      <section className={styles.section} aria-labelledby="create-collection">
        <h2 id="create-collection">Start a collection</h2>
        <form
          className={styles.form}
          onSubmit={(event) => {
            event.preventDefault();
            void mutation
              .submit({ command: "create", payload: metadataFrom(event.currentTarget) })
              .then((result) => {
                if (result?.status === "success")
                  router.push(`/account/collections/${result.id}`);
              });
          }}
        >
          <MetadataFields />
          <button disabled={mutation.pending} type="submit">
            {mutation.pending ? "Creating…" : "Create collection"}
          </button>
          <ActionStatus result={mutation.result} onRetry={mutation.retryLast} />
        </form>
      </section>
      <section className={styles.section} aria-labelledby="your-collections">
        <h2 id="your-collections">Your collections</h2>
        {collections.length ? (
          <ul className={styles.collectionList}>
            {collections.map((collection) => (
              <li key={collection.id}>
                <Link href={`/account/collections/${collection.id}`}>
                  <span className={styles.eyebrow}>
                    {collection.visibility} · {collection.itemCount} places
                  </span>
                  <strong>{collection.title}</strong>
                  <span>
                    {collection.status === "active"
                      ? collection.description || "No description yet."
                      : "Archived"}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className={styles.empty}>
            No collections yet. Start with a few places you want to revisit together.
          </p>
        )}
      </section>
    </main>
  );
}

export function CollectionManager({
  collection,
  places,
}: {
  collection: CollectionView;
  places: SelectableCanonicalPlace[];
}) {
  const mutation = useCollectionMutation();
  const active = collection.status === "active";
  const included = new Set(collection.items.map((item) => item.placeId));
  const available = places.filter((place) => !included.has(place.id));
  const run = (command: CollectionCommand) => void mutation.submit(command);
  const reorder = (from: number, to: number) => {
    const ids = collection.items.map((item) => item.placeId);
    const [moved] = ids.splice(from, 1);
    ids.splice(to, 0, moved);
    run({
      command: "reorder",
      payload: {
        collectionId: collection.id,
        expectedRevision: collection.revision,
        placeIds: ids,
      },
    });
  };
  return (
    <main className={styles.page} data-collection-manager={collection.id}>
      <nav className={styles.nav} aria-label="Collection management navigation">
        <Link href="/account/collections">← Collections</Link>
        <Link href="/account">Account</Link>
        {collection.visibility === "public" ? (
          <Link href={`/collections/${collection.slug}`}>View public collection</Link>
        ) : null}
      </nav>
      <header className={styles.header}>
        <p className={styles.eyebrow}>
          Private management · revision {collection.revision}
        </p>
        <h1>{collection.title}</h1>
        <p>
          {active
            ? "Update its public details and deliberate place order here."
            : "Archived collections remain private to you and cannot be changed."}
        </p>
      </header>
      {active ? (
        <>
          <section className={styles.section} aria-labelledby="collection-details">
            <h2 id="collection-details">Details</h2>
            <form
              className={styles.form}
              onSubmit={(event) => {
                event.preventDefault();
                run({
                  command: "update_metadata",
                  payload: {
                    collectionId: collection.id,
                    expectedRevision: collection.revision,
                    ...metadataFrom(event.currentTarget),
                  },
                });
              }}
            >
              <MetadataFields collection={collection} />
              <button disabled={mutation.pending} type="submit">
                Save details
              </button>
            </form>
          </section>
          <section className={styles.section} aria-labelledby="add-place">
            <h2 id="add-place">Add a verified place</h2>
            <form
              className={styles.form}
              onSubmit={(event) => {
                event.preventDefault();
                const form = new FormData(event.currentTarget);
                run({
                  command: "add_item",
                  payload: {
                    collectionId: collection.id,
                    expectedRevision: collection.revision,
                    placeId: String(form.get("placeId") ?? ""),
                    note: String(form.get("note") ?? "").trim(),
                  },
                });
              }}
            >
              {available.length ? (
                <>
                  <label>
                    Place
                    <select name="placeId" required defaultValue="">
                      <option disabled value="">
                        Choose a verified Vilnius place
                      </option>
                      {available.map((place) => (
                        <option key={place.id} value={place.id}>
                          {place.name} · {place.neighborhood}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Optional note
                    <textarea name="note" maxLength={500} />
                  </label>
                  <button disabled={mutation.pending} type="submit">
                    Add place
                  </button>
                </>
              ) : (
                <p className={styles.empty}>
                  Every currently verified canonical place is already here.
                </p>
              )}
            </form>
          </section>
        </>
      ) : null}
      <section className={styles.section} aria-labelledby="collection-order">
        <h2 id="collection-order">Place order</h2>
        {collection.items.length ? (
          <ol className={styles.itemList}>
            {collection.items.map((item, index) => (
              <li key={item.placeId}>
                <div>
                  <p className={styles.eyebrow}>Stop {index + 1}</p>
                  <h3>{item.name}</h3>
                  <p>{item.editorialSentence}</p>
                  {item.note ? (
                    <p className={styles.itemNote}>Your note: {item.note}</p>
                  ) : null}
                </div>
                {active ? (
                  <div
                    className={styles.itemActions}
                    aria-label={`Actions for ${item.name}`}
                  >
                    <button
                      disabled={mutation.pending || index === 0}
                      onClick={() => reorder(index, index - 1)}
                      type="button"
                    >
                      Move up
                    </button>
                    <button
                      disabled={mutation.pending || index === collection.items.length - 1}
                      onClick={() => reorder(index, index + 1)}
                      type="button"
                    >
                      Move down
                    </button>
                    <button
                      disabled={mutation.pending}
                      onClick={() =>
                        run({
                          command: "remove_item",
                          payload: {
                            collectionId: collection.id,
                            expectedRevision: collection.revision,
                            placeId: item.placeId,
                          },
                        })
                      }
                      type="button"
                    >
                      Remove
                    </button>
                  </div>
                ) : null}
              </li>
            ))}
          </ol>
        ) : (
          <p className={styles.empty}>This collection has no places yet.</p>
        )}
      </section>
      {active ? (
        <section className={styles.section} aria-labelledby="archive-collection">
          <h2 id="archive-collection">Archive</h2>
          <p>
            Archiving removes this collection from public view and stops further changes.
            Its place order stays intact.
          </p>
          <button
            disabled={mutation.pending}
            className={styles.secondaryButton}
            onClick={() =>
              run({
                command: "archive",
                payload: {
                  collectionId: collection.id,
                  expectedRevision: collection.revision,
                },
              })
            }
            type="button"
          >
            Archive collection
          </button>
        </section>
      ) : null}
      <ActionStatus result={mutation.result} onRetry={mutation.retryLast} />
    </main>
  );
}

export function PublicCollection({ collection }: { collection: CollectionView }) {
  const isPrivateOwnerView = collection.visibility === "private" && collection.isOwner;
  return (
    <main className={styles.page} data-public-collection={collection.slug}>
      <nav className={styles.nav} aria-label="Collection navigation">
        <Link href="/explore">← Explore Vilnius</Link>
        {collection.isOwner ? (
          <Link href={`/account/collections/${collection.id}`}>Manage collection</Link>
        ) : null}
      </nav>
      <header className={styles.header}>
        <p className={styles.eyebrow}>
          {isPrivateOwnerView
            ? "Private collection · only you can see this"
            : `${collection.provenanceKind} collection · ${collection.curatorLabel}`}
        </p>
        <h1>{collection.title}</h1>
        {collection.description ? <p>{collection.description}</p> : null}
      </header>
      <ol className={styles.publicList}>
        {collection.items.map((item, index) => (
          <li key={item.placeId}>
            <p className={styles.eyebrow}>Stop {index + 1}</p>
            <h2>
              <Link href={`/discoveries/${item.slug}`}>{item.name}</Link>
            </h2>
            <p>{item.editorialSentence}</p>
            {item.note ? <p className={styles.itemNote}>{item.note}</p> : null}
          </li>
        ))}
      </ol>
      {!collection.items.length ? (
        <p className={styles.empty}>No places have been added yet.</p>
      ) : null}
    </main>
  );
}
