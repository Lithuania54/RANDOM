import "server-only";
import { cache } from "react";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isEventSlug, parsePublicEvent, type PublicEvent } from "./event-contract";

const EVENT_SELECT =
  "id,slug,title,summary,starts_at,ends_at,time_zone,event_state,organizer_name,venue_name,venue_address,price_context,booking_url,source_kind,source_provider,source_event_id,source_url,source_observed_at,source_published_at,places(canonical_name,slug)";

/** RLS is deliberately the visibility boundary: absent, private, and unpublished rows all read null. */
export const findPublicEvent = cache(async function findPublicEvent(
  slug: string,
): Promise<PublicEvent | null> {
  if (!isEventSlug(slug)) return null;
  try {
    const client = await createSupabaseServerClient();
    // Keep the response boundary narrow so this public reader cannot accidentally expose
    // raw event columns as the event model evolves.
    const query = client.from("events").select(EVENT_SELECT) as unknown as {
      eq(
        column: string,
        value: string,
      ): {
        maybeSingle(): Promise<{ data: unknown; error: unknown }>;
      };
    };
    const { data, error } = await query.eq("slug", slug).maybeSingle();
    if (error) throw new Error("Events are temporarily unavailable.");
    if (!data) return null;
    const event = parsePublicEvent(data);
    if (!event) throw new Error("Events are temporarily unavailable.");
    return event;
  } catch (error) {
    console.error("[events] Public event read failed.");
    throw error instanceof Error
      ? new Error("Events are temporarily unavailable.")
      : new Error("Events are temporarily unavailable.");
  }
});
