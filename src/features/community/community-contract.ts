export const COMMUNITY_CATEGORIES = [
  "art",
  "culture",
  "food",
  "history",
  "nature",
  "viewpoint",
  "walk",
  "architecture",
] as const;
export const REVIEW_DIMENSIONS = ["quiet", "atmospheric", "unexpected"] as const;
export const REPORT_REASONS = [
  "incorrect",
  "unsafe",
  "rights",
  "spam",
  "harassment",
  "other",
] as const;
export const VILNIUS_PROPOSAL_BOUNDS = { west: 25, east: 25.5, south: 54.55, north: 54.85 };
export type CommunityKind = "submission" | "review" | "report";
export type ProposalFields = Partial<
  Record<
    "name" | "category" | "editorial_summary" | "official_address" | "operating_status",
    string
  >
>;
export type ReviewTraits = Partial<Record<(typeof REVIEW_DIMENSIONS)[number], -1 | 0 | 1>>;
export type SubmissionState =
  | "draft"
  | "submitted"
  | "under_review"
  | "needs_changes"
  | "accepted_for_curation"
  | "rejected"
  | "withdrawn";
export type ReviewState = "pending" | "published" | "rejected" | "hidden" | "withdrawn";
export interface CommunitySubmission {
  kind: "submission";
  id: string;
  submission_type: "new_place" | "place_correction";
  target_place_id: string | null;
  proposed_fields: ProposalFields;
  longitude: number | null;
  latitude: number | null;
  evidence: string[];
  reason: string;
  state: SubmissionState;
  revision: number;
  base_updated_at: string | null;
  base_snapshot: Record<string, unknown> | null;
  is_stale: boolean;
  author_feedback: string | null;
  created_at: string;
  is_owner: boolean;
  support_count: number;
  challenge_count: number;
  my_vote: { vote_type: "support" | "challenge"; revision: number } | null;
}
export interface CommunityReview {
  kind: "review";
  id: string;
  place_id: string;
  place_name: string;
  author_name: string;
  assessment: "Not for me" | "Mixed" | "Worth the visit";
  body: string;
  visit_context: string | null;
  visited_on: string | null;
  traits: ReviewTraits;
  state: ReviewState;
  revision: number;
  created_at: string;
  is_owner: boolean;
}
export interface CommunityReport {
  kind: "report";
  id: string;
  target_type: CommunityKind | "place";
  target_id: string;
  reason: string;
  details: string | null;
  state: "open" | "under_review" | "resolved" | "dismissed";
  revision: number;
  created_at: string;
}
export type CommunityItem = CommunitySubmission | CommunityReview | CommunityReport;
export interface CommunityHome {
  submissions: CommunitySubmission[];
  proposals: CommunitySubmission[];
  reviews: CommunityReview[];
  reports: CommunityReport[];
  is_moderator: boolean;
}
export interface CommunityPlace {
  reviews: CommunityReview[];
  sample_count: number;
}
export interface ModerationQueue {
  items: {
    id: string;
    kind: CommunityKind;
    title: string;
    state: string;
    revision: number;
    created_at: string;
  }[];
}
export interface ModerationDetail {
  item: CommunityItem;
  author_name: string;
  current_place: Record<string, unknown> | null;
  history: {
    id: string;
    action: string;
    previous_state: string | null;
    next_state: string;
    revision: number;
    actor_name: string;
    note: string | null;
    changed_content: Record<string, unknown>;
    created_at: string;
  }[];
}
export interface CanonicalCommunityPlace {
  id: string;
  slug: string;
  name: string;
  category: string;
  editorial_summary: string;
  official_address: string;
  operating_status: string;
  updated_at: string;
  longitude: number;
  latitude: number;
}
export type CommunityCommand =
  | {
      command: "submission_save";
      payload: {
        id?: string;
        expected_revision: number;
        submission_type: "new_place" | "place_correction";
        target_place_id: string | null;
        proposed_fields: ProposalFields;
        longitude: number | null;
        latitude: number | null;
        evidence: string[];
        reason: string;
        base_updated_at: string | null;
        submit: boolean;
      };
    }
  | {
      command: "submission_withdraw" | "review_withdraw";
      payload: { id: string; expected_revision: number };
    }
  | {
      command: "review_save";
      payload: {
        place_id: string;
        expected_revision: number;
        overall_value: 0 | 0.5 | 1;
        body: string;
        visit_context: string;
        visited_on: string | null;
        traits: ReviewTraits;
      };
    }
  | {
      command: "vote";
      payload: {
        submission_id: string;
        vote_type: "support" | "challenge" | null;
        expected_revision: number;
      };
    }
  | {
      command: "report_create";
      payload: {
        target_type: "place" | "review" | "submission";
        target_id: string;
        reason: (typeof REPORT_REASONS)[number];
        details: string;
      };
    }
  | {
      command: "moderate";
      payload: {
        kind: CommunityKind;
        id: string;
        expected_revision: number;
        action:
          | "begin_review"
          | "needs_changes"
          | "accept_for_curation"
          | "reject"
          | "publish"
          | "hide"
          | "restore"
          | "resolve"
          | "dismiss";
        note: string;
        author_message?: string;
      };
    };
export type CommunityRequest = CommunityCommand & { operationId: string };
export type CommunityActionResult =
  | { status: "success"; id: string; state: string; revision: number; duplicate: boolean }
  | {
      status: "error";
      code: "invalid" | "unauthorized" | "stale" | "rate-limited" | "unavailable";
      message: string;
    };
