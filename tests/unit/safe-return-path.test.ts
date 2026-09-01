import { describe, expect, it } from "vitest";

import { getSafeReturnPath } from "@/features/auth/safe-return-path";

describe("getSafeReturnPath", () => {
  it("keeps legitimate internal destinations", () => {
    expect(getSafeReturnPath("/contribute?draft=place#details")).toBe(
      "/contribute?draft=place#details",
    );
  });

  it.each([
    "https://attacker.invalid/collect",
    "//attacker.invalid/collect",
    "/\\attacker.invalid/collect",
    "javascript:alert(1)",
    "/sign-in?returnTo=/contribute",
    "/auth/callback?code=sensitive",
    "/reset-password",
    `/explore${String.fromCharCode(10)}malformed`,
  ])("rejects unsafe or recursive auth destination %s", (candidate) => {
    expect(getSafeReturnPath(candidate)).toBe("/explore");
  });

  it("honors a caller-provided safe fallback", () => {
    expect(getSafeReturnPath(null, "/account")).toBe("/account");
  });
});
