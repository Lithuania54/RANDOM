import { describe, expect, it } from "vitest";
import {
  assessmentFor,
  diffProposal,
  findDuplicateHints,
  isSafeEvidenceUrl,
  validateCommunityRequest,
} from "@/features/community/community-validation";

const operationId = "90000000-0000-4000-8000-000000000001";
const placeId = "50000000-0000-4000-8000-000000000001";
const submissionId = "70000000-0000-4000-8000-000000000001";
const reviewId = "71000000-0000-4000-8000-000000000001";

describe("community command contract", () => {
  it("accepts a bounded new-place draft and a correction with an exact base timestamp", () => {
    const draft = validateCommunityRequest({
      operationId,
      command: "submission_save",
      payload: {
        expected_revision: 0,
        submission_type: "new_place",
        target_place_id: null,
        proposed_fields: {
          name: "A considered Vilnius place",
          category: "art",
          editorial_summary:
            "A source-backed proposal with enough factual context for review.",
          official_address: "Example g. 1, Vilnius",
        },
        longitude: 25.28,
        latitude: 54.68,
        evidence: ["https://example.org/source"],
        reason: "It has a clear public source and fills a local cultural gap.",
        base_updated_at: null,
        submit: false,
      },
    });
    expect(draft).toMatchObject({ valid: true });

    const correction = validateCommunityRequest({
      operationId,
      command: "submission_save",
      payload: {
        id: submissionId,
        expected_revision: 2,
        submission_type: "place_correction",
        target_place_id: placeId,
        proposed_fields: { official_address: "Updated, source-backed address" },
        longitude: null,
        latitude: null,
        evidence: ["https://example.org/correction"],
        reason: "The published address differs from the official source.",
        base_updated_at: "2026-09-05T12:00:00.000Z",
        submit: true,
      },
    });
    expect(correction).toMatchObject({ valid: true });
  });

  it("rejects unsupported proposal fields, malformed geography, and unsafe evidence", () => {
    for (const payload of [
      {
        expected_revision: 0,
        submission_type: "new_place",
        target_place_id: null,
        proposed_fields: { publication_state: "published" },
        longitude: 25.28,
        latitude: 54.68,
        evidence: ["https://example.org/source"],
        reason: "A sufficiently detailed explanation for moderation review.",
        base_updated_at: null,
        submit: false,
      },
      {
        expected_revision: 0,
        submission_type: "new_place",
        target_place_id: null,
        proposed_fields: { name: "Outside scope", category: "art" },
        longitude: 24.9,
        latitude: 54.68,
        evidence: ["https://example.org/source"],
        reason: "A sufficiently detailed explanation for moderation review.",
        base_updated_at: null,
        submit: false,
      },
      {
        expected_revision: 0,
        submission_type: "new_place",
        target_place_id: null,
        proposed_fields: { name: "Unsafe evidence", category: "art" },
        longitude: 25.28,
        latitude: 54.68,
        evidence: ["http://127.0.0.1/private"],
        reason: "A sufficiently detailed explanation for moderation review.",
        base_updated_at: null,
        submit: false,
      },
    ]) {
      expect(
        validateCommunityRequest({ operationId, command: "submission_save", payload }),
      ).toMatchObject({ valid: false });
    }
  });

  it("accepts only the three discrete review dimensions and assessment values", () => {
    const request = validateCommunityRequest({
      operationId,
      command: "review_save",
      payload: {
        place_id: placeId,
        expected_revision: 0,
        overall_value: 0.5,
        body: "A concise, grounded account of a visit with enough context to review.",
        visit_context: "weekday afternoon",
        visited_on: "2026-09-01",
        traits: { quiet: 1, atmospheric: 0, unexpected: -1 },
      },
    });
    expect(request).toMatchObject({ valid: true });
    expect(assessmentFor(0)).toBe("Not for me");
    expect(assessmentFor(0.5)).toBe("Mixed");
    expect(assessmentFor(1)).toBe("Worth the visit");

    for (const invalid of [
      { overall_value: 0.8, traits: {} },
      { overall_value: 1, traits: { quiet: 0.5 } },
      { overall_value: 1, traits: { crowding: 1 } },
    ]) {
      expect(
        validateCommunityRequest({
          operationId,
          command: "review_save",
          payload: {
            place_id: placeId,
            expected_revision: 0,
            body: "A concise, grounded account of a visit with enough context to review.",
            visit_context: "weekday afternoon",
            visited_on: "2026-09-01",
            ...invalid,
          },
        }),
      ).toMatchObject({ valid: false });
    }
  });

  it("requires revisions and bounded moderator notes for consequential commands", () => {
    const validVote = validateCommunityRequest({
      operationId,
      command: "vote",
      payload: { submission_id: submissionId, vote_type: "support", expected_revision: 3 },
    });
    expect(validVote).toMatchObject({ valid: true });
    expect(
      validateCommunityRequest({
        operationId,
        command: "vote",
        payload: { submission_id: submissionId, vote_type: "support" },
      }),
    ).toMatchObject({ valid: false });
    expect(
      validateCommunityRequest({
        operationId,
        command: "moderate",
        payload: {
          kind: "submission",
          id: submissionId,
          expected_revision: 3,
          action: "needs_changes",
          note: "Too short",
          author_message: "Please add a source.",
        },
      }),
    ).toMatchObject({ valid: false });
    expect(
      validateCommunityRequest({
        operationId,
        command: "moderate",
        payload: {
          kind: "submission",
          id: submissionId,
          expected_revision: 3,
          action: "needs_changes",
          note: "The proposed location needs a source that confirms the point and public name.",
          author_message:
            "Please add an official or reliably maintained source for this location.",
        },
      }),
    ).toMatchObject({ valid: true });
  });

  it("validates reports and withdrawal IDs without accepting browser ownership fields", () => {
    expect(
      validateCommunityRequest({
        operationId,
        command: "report_create",
        payload: {
          target_type: "review",
          target_id: reviewId,
          reason: "spam",
          details: "This appears to advertise an unrelated service.",
        },
      }),
    ).toMatchObject({ valid: true });
    expect(
      validateCommunityRequest({
        operationId,
        command: "report_create",
        payload: {
          target_type: "review",
          target_id: reviewId,
          reason: "spam",
          details: "This appears to advertise an unrelated service.",
          reporter_id: "forged-user-id",
        },
      }),
    ).toMatchObject({ valid: false });
    expect(
      validateCommunityRequest({
        operationId,
        command: "report_create",
        payload: {
          target_type: "profile",
          target_id: reviewId,
          reason: "spam",
          details: "Unsupported target.",
        },
      }),
    ).toMatchObject({ valid: false });
    expect(
      validateCommunityRequest({
        operationId,
        command: "review_withdraw",
        payload: { id: reviewId, expected_revision: 1 },
      }),
    ).toMatchObject({ valid: true });
  });
});

describe("community presentation helpers", () => {
  it("only accepts public HTTPS evidence URLs without credentials, IP literals, or local hosts", () => {
    for (const url of [
      "https://example.org/evidence",
      "https://www.vilnius.lt/verified-source?record=1",
    ])
      expect(isSafeEvidenceUrl(url)).toBe(true);
    for (const url of [
      "http://example.org/plain-http",
      "https://user:pass@example.org/private",
      "https://localhost/evidence",
      "https://127.0.0.1/evidence",
      "https://[::1]/evidence",
      "not a url",
    ])
      expect(isSafeEvidenceUrl(url)).toBe(false);
  });

  it("creates an auditable field-level correction diff without generic JSON patches", () => {
    expect(
      diffProposal(
        { name: "Old name", category: "art", ignored: "unchanged" },
        { name: "New name", category: "art" },
      ),
    ).toEqual([{ field: "name", previous: "Old name", proposed: "New name" }]);
  });

  it("returns deterministic nearby/name duplicate hints without auto-merging", () => {
    const hints = findDuplicateHints("Open Gallery", 25.28, 54.68, [
      {
        id: "vno-001",
        name: "Open Gallery",
        longitude: 25.2802,
        latitude: 54.6801,
        kind: "place",
        href: "/discoveries/open-gallery",
      },
      {
        id: submissionId,
        name: "Another place",
        longitude: 25.45,
        latitude: 54.82,
        kind: "submission",
        href: "/contribute/submissions/example",
      },
    ]);
    expect(hints).toEqual([
      expect.objectContaining({ id: "vno-001", kind: "place", name: "Open Gallery" }),
    ]);
  });
});
