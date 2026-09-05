"use client";
import type { SaveControlState } from "./use-saved-places";

export function SaveButton({
  state,
  onClick,
}: {
  state: SaveControlState;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={state.saved}
      aria-busy={state.pending}
      aria-label={
        state.retry
          ? "Retry saved place update"
          : state.saved
            ? "Remove from saved"
            : "Save place"
      }
      disabled={state.pending}
      onClick={onClick}
      data-save-state={
        state.pending
          ? "pending"
          : state.retry
            ? "error"
            : state.saved
              ? "saved"
              : "unsaved"
      }
    >
      <i aria-hidden="true" />{" "}
      {state.pending ? "Updating…" : state.retry ? "Retry" : state.saved ? "Saved" : "Save"}
    </button>
  );
}
