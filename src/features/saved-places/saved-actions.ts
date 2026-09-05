"use server";
import { isSaveIntent, type SaveResult } from "./saved-contract";
import { saveWithSession } from "./saved-repository";
import { loadSavedSnapshot } from "./saved-repository";
import { getCurrentAccount } from "@/features/auth/authorization";
import type { SavedSnapshot } from "./saved-contract";

export async function setSavedPlaceAction(input: unknown): Promise<SaveResult> {
  if (!isSaveIntent(input))
    return { status: "error", message: "That save request is invalid." };
  // No revalidatePath/refresh here: saving must not immediately rerank the mounted world.
  return saveWithSession(input);
}

export async function readSavedPlacesAction(): Promise<SavedSnapshot> {
  const account = await getCurrentAccount();
  return loadSavedSnapshot(account?.id ?? null);
}
