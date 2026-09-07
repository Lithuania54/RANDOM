"use server";

import type { CollectionActionResult } from "./collection-contract";
import { executeCollectionCommand } from "./collection-repository";
import { validateCollectionRequest } from "./collection-validation";

export async function runCollectionAction(input: unknown): Promise<CollectionActionResult> {
  const parsed = validateCollectionRequest(input);
  if (!parsed.valid) return { status: "error", code: "invalid", message: parsed.message };
  return executeCollectionCommand(parsed.value);
}
