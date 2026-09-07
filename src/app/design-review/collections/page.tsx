import { notFound } from "next/navigation";

import type {
  CollectionView,
  SelectableCanonicalPlace,
} from "@/features/collections/collection-contract";
import { CollectionManager, PublicCollection } from "@/features/collections/collection-ui";

const items: CollectionView["items"] = [
  {
    placeId: "81000000-0000-4000-8000-000000000001",
    stableKey: "review-quiet-courtyard",
    slug: "open-gallery",
    name: "Open Gallery",
    editorialSentence: "A controlled canonical-place specimen for collection review.",
    note: "Begin with the outdoor work before the light changes.",
    position: 0,
  },
  {
    placeId: "81000000-0000-4000-8000-000000000002",
    stableKey: "review-riverside-room",
    slug: "uzupis-art-incubator",
    name: "Užupis Art Incubator",
    editorialSentence: "A second controlled place keeps the authored order legible.",
    note: null,
    position: 1,
  },
  {
    placeId: "81000000-0000-4000-8000-000000000003",
    stableKey: "review-garden-ending",
    slug: "bernardine-garden",
    name: "Bernardine Garden",
    editorialSentence: "A final controlled place demonstrates the deliberate ending.",
    note: "Leave time for an unhurried finish.",
    position: 2,
  },
];

const publicCollection: CollectionView = {
  id: "82000000-0000-4000-8000-000000000001",
  slug: "collection-review-specimen",
  title: "Three measured Vilnius pauses",
  description:
    "A development-only editorial specimen for hierarchy, provenance, notes, and order.",
  coverTreatment: "atlas",
  visibility: "public",
  status: "active",
  provenanceKind: "editorial",
  curatorLabel: "Vilnius Discovery editorial",
  revision: 4,
  itemCount: items.length,
  isOwner: false,
  items,
};

const privateCollection: CollectionView = {
  ...publicCollection,
  id: "82000000-0000-4000-8000-000000000002",
  slug: "private-collection-review-specimen",
  title: "A private reordered afternoon",
  description: "Owner-only management and deterministic reordered-place state.",
  visibility: "private",
  provenanceKind: "member",
  curatorLabel: "Review member",
  revision: 8,
  isOwner: true,
  items: [items[2], items[0], items[1]].map((item, position) => ({
    ...item,
    position,
  })),
};

const availablePlaces: SelectableCanonicalPlace[] = [
  {
    id: "81000000-0000-4000-8000-000000000004",
    stableKey: "review-museum",
    slug: "mo-museum",
    name: "MO Museum",
    neighborhood: "Senamiestis",
    category: "museum",
  },
];

export default function CollectionDesignReviewPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <div data-development-review="collections">
      <header style={{ margin: "0 auto", maxWidth: 960, padding: "2rem 1rem" }}>
        <p>Development-only review</p>
        <h1>Collection states</h1>
        <p>Controlled specimens only; none of these records are public activity.</p>
      </header>
      <section aria-label="Public collection specimen">
        <PublicCollection collection={publicCollection} />
      </section>
      <section
        aria-label="Private owner and reorder specimen"
        style={{ borderTop: "1px solid var(--line-subtle)" }}
      >
        <CollectionManager collection={privateCollection} places={availablePlaces} />
      </section>
      <section style={{ borderTop: "1px solid var(--line-subtle)" }}>
        <PublicCollection
          collection={{
            ...publicCollection,
            id: "82000000-0000-4000-8000-000000000003",
            slug: "empty-collection-review-specimen",
            title: "Empty collection",
            itemCount: 0,
            items: [],
          }}
        />
      </section>
      <section
        aria-label="Collection error specimen"
        style={{
          borderTop: "1px solid var(--line-subtle)",
          margin: "0 auto",
          maxWidth: 960,
          padding: "2rem 1rem",
        }}
      >
        <h2>Unavailable collection</h2>
        <p>
          The collection could not be confirmed. No ordering or visibility change was made.
        </p>
      </section>
    </div>
  );
}
