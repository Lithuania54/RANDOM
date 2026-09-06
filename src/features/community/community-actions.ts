"use server";

import type { CommunityActionResult } from "./community-contract";
import { validateCommunityRequest } from "./community-validation";
import { executeCommunityCommand } from "./community-server";

export async function runCommunityAction(input: unknown): Promise<CommunityActionResult> {
  const parsed = validateCommunityRequest(input);
  if (!parsed.valid) return { status: "error", code: "invalid", message: parsed.message };
  // No Explore revalidation: community evidence cannot mutate ranking or map state.
  return executeCommunityCommand(parsed.value);
}
