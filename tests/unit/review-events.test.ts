import { describe, expect, it } from "vitest";
import { additionalReviewEvents } from "@/features/design-redesign-v2/additional-review-events";
import {
  reviewEventDateLabel,
  reviewEventGroup,
  reviewEventStatus,
  reviewProgramme,
  type ReviewEvent,
} from "@/features/design-redesign-v2/review-event";

const exhibition: ReviewEvent = {
  slug: "test-exhibition",
  title: "Test exhibition",
  category: "Art",
  venueName: "Test venue",
  startDate: "2026-09-01",
  endDate: "2026-09-14",
  sourceDate: "2026-09-01 - 2026-09-14",
  sourceUrl: "https://www.vilnius-events.lt/en/",
  sourceProvider: "Go Vilnius",
  observedAt: "2026-09-14",
};

describe("Expanded review programme", () => {
  it("contains at least 100 unique, dated, source-linked event records", () => {
    expect(additionalReviewEvents.length).toBeGreaterThanOrEqual(100);
    expect(new Set(additionalReviewEvents.map((event) => event.slug)).size).toBe(
      additionalReviewEvents.length,
    );
    for (const event of additionalReviewEvents) {
      expect(event.sourceUrl).toMatch(/^https:\/\/www\.vilnius-events\.lt\/en\/event\//);
      expect(event.title.trim()).not.toBe("");
      expect(event.venueName.trim()).not.toBe("");
      expect(event.startDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(event.endDate >= event.startDate).toBe(true);
      expect(event.sourceDate).toContain(event.startDate);
      if (event.startTime) expect(event.sourceDate).toContain(event.startTime);
      if (event.endTime) expect(event.sourceDate).toContain(event.endTime);
      expect(Number.isNaN(Date.parse(event.startDate))).toBe(false);
    }
  });

  it("keeps a date-only exhibition current through its Vilnius end date without inventing hours", () => {
    expect(reviewEventGroup(exhibition, new Date("2026-09-14T20:59:00Z"))).toBe("ongoing");
    expect(reviewEventGroup(exhibition, new Date("2026-09-14T21:00:00Z"))).toBe("past");
    expect(reviewEventDateLabel(exhibition)).not.toContain("00:00");
    expect(reviewEventStatus(exhibition, new Date("2026-09-14T12:00:00Z"))).toContain(
      "check hours",
    );
  });

  it("does not claim a started event without an end time is still live", () => {
    const event = { ...exhibition, startDate: "2026-09-14", startTime: "18:00" };
    expect(reviewEventGroup(event, new Date("2026-09-14T14:00:00Z"))).toBe("upcoming");
    expect(reviewEventStatus(event, new Date("2026-09-14T16:00:00Z"))).toBe(
      "Started · check programme",
    );
    expect(
      reviewEventGroup({ ...event, endTime: "19:00" }, new Date("2026-09-14T16:00:00Z")),
    ).toBe("past");
  });

  it("remains available when the existing database event is unavailable", () => {
    expect(reviewProgramme(additionalReviewEvents, null)).toHaveLength(
      additionalReviewEvents.length,
    );
  });
});
