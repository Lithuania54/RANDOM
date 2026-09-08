import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  rpc: vi.fn(),
  eventResult: { data: null as unknown, error: null as unknown },
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/config", () => ({
  getSupabasePublicConfig: () => ({
    url: "https://example.supabase.co",
    publishableKey: "pk",
  }),
}));
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: async () => ({
    rpc: state.rpc,
    from: () => ({
      select: () => ({
        eq: () => ({ maybeSingle: async () => state.eventResult }),
      }),
    }),
  }),
}));

import { loadPublicCollection } from "@/features/collections/collection-repository";
import { findPublicEvent } from "@/features/events/event-repository";
import {
  loadAuthoredRoute,
  loadExploreAuthoredRoute,
} from "@/features/routes/route-repository";

describe("public story repository failure semantics", () => {
  beforeEach(() => {
    state.rpc.mockReset();
    state.eventResult = { data: null, error: null };
  });

  it("keeps an unpublished route absent and never resurrects it in Explore", async () => {
    state.rpc.mockResolvedValue({ data: null, error: null });

    await expect(loadAuthoredRoute("four-versions-of-vilnius")).resolves.toBeNull();
    await expect(loadExploreAuthoredRoute()).resolves.toBeNull();
  });

  it("throws for route dependency and mapping failures while Explore uses its named outage fallback", async () => {
    state.rpc.mockResolvedValueOnce({ data: null, error: { message: "offline" } });
    await expect(loadAuthoredRoute("four-versions-of-vilnius")).rejects.toThrow(
      "Routes are temporarily unavailable.",
    );
    state.rpc.mockResolvedValueOnce({ data: { id: "malformed" }, error: null });
    await expect(loadAuthoredRoute("four-versions-of-vilnius")).rejects.toThrow(
      "Routes are temporarily unavailable.",
    );
    state.rpc.mockResolvedValueOnce({ data: null, error: { message: "offline" } });
    await expect(loadExploreAuthoredRoute()).resolves.toMatchObject({
      slug: "four-versions-of-vilnius",
      provenance: "editorial",
    });
  });

  it("distinguishes missing events from dependency and malformed responses", async () => {
    await expect(findPublicEvent("missing-event")).resolves.toBeNull();
    state.eventResult = { data: null, error: { message: "offline" } };
    await expect(findPublicEvent("missing-event")).rejects.toThrow(
      "Events are temporarily unavailable.",
    );
    state.eventResult = { data: { id: "malformed" }, error: null };
    await expect(findPublicEvent("missing-event")).rejects.toThrow(
      "Events are temporarily unavailable.",
    );
  });

  it("distinguishes missing collections from RPC and malformed responses", async () => {
    state.rpc.mockResolvedValueOnce({ data: null, error: null });
    await expect(loadPublicCollection("missing-collection")).resolves.toBeNull();
    state.rpc.mockResolvedValueOnce({ data: null, error: { message: "offline" } });
    await expect(loadPublicCollection("missing-collection")).rejects.toThrow(
      "Collections are temporarily unavailable.",
    );
    state.rpc.mockResolvedValueOnce({ data: { id: "malformed" }, error: null });
    await expect(loadPublicCollection("missing-collection")).rejects.toThrow(
      "Collections are temporarily unavailable.",
    );
  });
});
