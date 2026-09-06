import { notFound } from "next/navigation";

import { CommunityItems } from "@/features/community/community-ui";
import type {
  CommunityHome,
  CommunitySubmission,
  ModerationQueue,
} from "@/features/community/community-contract";

export const dynamic = "force-dynamic";

const baseSubmission: CommunitySubmission = {
  kind: "submission",
  id: "00000000-0000-4000-8000-000000000010",
  submission_type: "new_place",
  target_place_id: null,
  proposed_fields: {
    name: "Development community specimen",
    category: "art",
    editorial_summary: "Clearly labelled non-production evidence for visual review.",
    official_address: "Development g. 1, Vilnius",
  },
  longitude: 25.28,
  latitude: 54.68,
  evidence: ["https://example.org/development-evidence"],
  reason: "A non-production specimen for reviewing labels and evidence hierarchy.",
  state: "under_review",
  revision: 2,
  base_updated_at: null,
  base_snapshot: null,
  is_stale: false,
  author_feedback: null,
  created_at: "2026-09-06T00:00:00Z",
  is_owner: false,
  support_count: 1,
  challenge_count: 0,
  my_vote: null,
};

const specimenHome: CommunityHome = {
  is_moderator: false,
  submissions: [
    {
      ...baseSubmission,
      id: "00000000-0000-4000-8000-000000000012",
      state: "submitted",
      is_owner: true,
    },
    {
      ...baseSubmission,
      id: "00000000-0000-4000-8000-000000000013",
      submission_type: "place_correction",
      target_place_id: "00000000-0000-4000-8000-000000000099",
      proposed_fields: { name: "Proposed corrected name" },
      state: "needs_changes",
      is_owner: true,
      author_feedback: "Add a source that directly supports the proposed name.",
    },
    {
      ...baseSubmission,
      id: "00000000-0000-4000-8000-000000000014",
      state: "rejected",
      is_owner: true,
    },
    {
      ...baseSubmission,
      id: "00000000-0000-4000-8000-000000000015",
      state: "accepted_for_curation",
      is_owner: true,
    },
  ],
  reviews: [
    {
      kind: "review",
      id: "00000000-0000-4000-8000-000000000016",
      place_id: "00000000-0000-4000-8000-000000000099",
      place_name: "Development place",
      author_name: "Development contributor",
      assessment: "Mixed",
      body: "A personal observation awaiting moderation.",
      visit_context: "weekday afternoon",
      visited_on: "2026-08-01",
      traits: { quiet: 1, atmospheric: 0, unexpected: -1 },
      state: "pending",
      revision: 1,
      created_at: "2026-09-06T00:00:00Z",
      is_owner: true,
    },
  ],
  reports: [
    {
      kind: "report",
      id: "00000000-0000-4000-8000-000000000017",
      target_type: "review",
      target_id: "00000000-0000-4000-8000-000000000016",
      reason: "incorrect",
      details: "Private non-production report specimen.",
      state: "open",
      revision: 1,
      created_at: "2026-09-06T00:00:00Z",
    },
  ],
  proposals: [baseSubmission],
};

const specimenQueue: ModerationQueue = {
  items: [
    {
      id: baseSubmission.id,
      kind: "submission",
      title: "Development community specimen",
      state: "under_review",
      revision: 2,
      created_at: "2026-09-06T00:00:00Z",
    },
    {
      id: specimenHome.reports[0].id,
      kind: "report",
      title: "Private report specimen",
      state: "open",
      revision: 1,
      created_at: "2026-09-06T00:00:00Z",
    },
  ],
};

export default async function CommunityReviewPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <main data-development-review="community">
      <p>Development-only specimen. These records are not production community activity.</p>
      <h1>Community workflow review</h1>
      <section>
        <h2>New place, correction, review and report states</h2>
        <CommunityItems
          items={[
            ...specimenHome.submissions,
            ...specimenHome.reviews,
            ...specimenHome.reports,
          ]}
        />
      </section>
      <section>
        <h2>Confirmation is evidence only</h2>
        <CommunityItems items={specimenHome.proposals} />
        <p>1 support · 0 challenge. These counts do not publish a place.</p>
      </section>
      <section>
        <h2>Honest empty community state</h2>
        <p>No published community experiences yet. The editorial record remains primary.</p>
      </section>
      <section>
        <h2>Moderator queue</h2>
        <ul>
          {specimenQueue.items.map((item) => (
            <li key={`${item.kind}-${item.id}`}>
              {item.kind} · {item.title} · {item.state} · revision {item.revision}
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h2>Moderator detail and history</h2>
        <p>Current canonical value → proposed value</p>
        <p>create · submitted → under_review · revision 2 · private note retained</p>
      </section>
      <section>
        <h2>Validation error</h2>
        <p role="alert">
          Check the required fields, evidence URLs, location and allowed values.
        </p>
      </section>
    </main>
  );
}
