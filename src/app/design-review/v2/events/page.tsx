import { notFound } from "next/navigation";
import { V2Events } from "@/features/design-redesign-v2/v2-events";
import { additionalReviewEvents } from "@/features/design-redesign-v2/additional-review-events";
import { reviewProgramme } from "@/features/design-redesign-v2/review-event";
import { phase2TReviewPlaces } from "@/features/design-redesign-v2/phase2t-review-data";

export default function EventsPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <V2Events
      events={reviewProgramme(additionalReviewEvents, null)}
      places={phase2TReviewPlaces}
    />
  );
}
