"use client";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { readSavedPlacesAction, setSavedPlaceAction } from "./saved-actions";
import { saveSignInHref } from "./save-return";
import type { SaveIntent, SaveResult, SavedSnapshot } from "./saved-contract";

export interface SaveControlState {
  saved: boolean;
  pending: boolean;
  message: string;
  retry: boolean;
}
export function useSavedPlaces(
  snapshot: SavedSnapshot,
  authenticated: boolean,
  mutate: (input: SaveIntent) => Promise<SaveResult> = setSavedPlaceAction,
) {
  const [ids, setIds] = useState(() => new Set(snapshot.ids));
  const confirmed = useRef(new Set(snapshot.ids));
  const operations = useRef(new Map<string, SaveIntent>());
  const inFlight = useRef(new Set<string>());
  const revision = useRef(0);
  const [states, setStates] = useState<Record<string, Omit<SaveControlState, "saved">>>({});
  const owner = useRef(snapshot.ownerKey);
  const [renderedOwner, setRenderedOwner] = useState(snapshot.ownerKey);
  if (renderedOwner !== snapshot.ownerKey) {
    setRenderedOwner(snapshot.ownerKey);
    setIds(new Set(snapshot.ids));
    setStates({});
  }
  useLayoutEffect(() => {
    if (owner.current === snapshot.ownerKey) return;
    owner.current = snapshot.ownerKey;
    confirmed.current = new Set(snapshot.ids);
    operations.current.clear();
    inFlight.current.clear();
  }, [snapshot.ownerKey, snapshot.ids]);
  useEffect(() => {
    if (!authenticated) return;
    let disposed = false;
    async function refresh() {
      if (inFlight.current.size || operations.current.size) return;
      const startedRevision = revision.current;
      try {
        const fresh = await readSavedPlacesAction();
        if (
          disposed ||
          revision.current !== startedRevision ||
          inFlight.current.size ||
          operations.current.size ||
          fresh.status === "unavailable"
        )
          return;
        if (fresh.ownerKey !== owner.current) {
          confirmed.current.clear();
          setIds(new Set());
          setStates({});
          return;
        }
        const previousIds = confirmed.current;
        const freshIds = new Set(fresh.ids);
        setStates((current) =>
          Object.fromEntries(
            Object.entries(current).filter(
              ([id]) => previousIds.has(id) === freshIds.has(id),
            ),
          ),
        );
        confirmed.current = new Set(fresh.ids);
        setIds(new Set(fresh.ids));
      } catch {
        /* Keep the last confirmed state; a failed refresh is not an unsave. */
      }
    }
    void refresh();
    window.addEventListener("focus", refresh);
    window.addEventListener("popstate", refresh);
    return () => {
      disposed = true;
      window.removeEventListener("focus", refresh);
      window.removeEventListener("popstate", refresh);
    };
  }, [authenticated, snapshot.ownerKey]);
  function control(id: string): SaveControlState {
    return {
      saved: ids.has(id),
      ...(states[id] ?? {
        pending: false,
        message:
          snapshot.status === "unavailable"
            ? "Saved state is unavailable. Try again to save this place."
            : "",
        retry: false,
      }),
    };
  }
  async function toggle(id: string, returnTo: string) {
    if (inFlight.current.has(id)) return;
    if (!authenticated) {
      window.location.assign(saveSignInHref(returnTo));
      return;
    }
    const mutationOwner = owner.current;
    revision.current += 1;
    const input = operations.current.get(id) ?? {
      discoveryId: id,
      saved: !confirmed.current.has(id),
      operationId: crypto.randomUUID(),
    };
    operations.current.set(id, input);
    inFlight.current.add(id);
    const previous = confirmed.current.has(id);
    setIds((current) => {
      const next = new Set(current);
      if (input.saved) next.add(id);
      else next.delete(id);
      return next;
    });
    setStates((current) => ({
      ...current,
      [id]: { pending: true, message: input.saved ? "Saving…" : "Removing…", retry: false },
    }));
    let result: SaveResult;
    try {
      result = await mutate(input);
    } catch {
      result = {
        status: "error",
        message: "Connection interrupted. Your saved state is unconfirmed; retry to check.",
      };
    }
    if (owner.current !== mutationOwner) return;
    const saved = result.status === "success" ? result.saved : previous;
    if (saved) confirmed.current.add(id);
    else confirmed.current.delete(id);
    setIds((current) => {
      const next = new Set(current);
      if (saved) next.add(id);
      else next.delete(id);
      return next;
    });
    inFlight.current.delete(id);
    if (result.status === "success") {
      operations.current.delete(id);
      setStates((current) => ({
        ...current,
        [id]: {
          pending: false,
          message: saved ? "Saved to your places." : "Removed from saved places.",
          retry: false,
        },
      }));
    } else {
      setStates((current) => ({
        ...current,
        [id]: {
          pending: false,
          message:
            result.status === "error"
              ? result.message
              : "Your session ended. Sign in to continue.",
          retry: true,
        },
      }));
      if (result.status === "auth-required")
        window.location.assign(saveSignInHref(returnTo));
    }
  }
  return { ids, control, toggle };
}
