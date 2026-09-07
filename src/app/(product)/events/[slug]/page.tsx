import { notFound } from "next/navigation";

import { EventPage } from "@/features/events/event-page";
import { findPublicEvent } from "@/features/events/event-repository";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function PublicEventPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const event = await findPublicEvent(slug);
  if (!event) notFound();
  return <EventPage event={event} />;
}
