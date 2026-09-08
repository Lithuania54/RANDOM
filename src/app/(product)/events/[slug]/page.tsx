import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { EventPage } from "@/features/events/event-page";
import { findPublicEvent } from "@/features/events/event-repository";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const event = await findPublicEvent(slug);
  if (!event) return { title: "Event not found", robots: { index: false } };
  return {
    title: event.title,
    description: event.summary,
    alternates: { canonical: `/events/${event.slug}` },
    openGraph: {
      title: event.title,
      description: event.summary,
      url: `/events/${event.slug}`,
    },
  };
}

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
