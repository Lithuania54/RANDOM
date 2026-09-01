import { describe, expect, it } from "vitest";

import { readDisplayName, readEmail, readPassword } from "@/features/auth/auth-validation";

describe("authentication form validation", () => {
  it("normalizes a valid email and preserves an accepted password", () => {
    const emailData = new FormData();
    emailData.set("email", "  EXPLORER@EXAMPLE.COM ");
    const passwordData = new FormData();
    passwordData.set("password", "Vilnius42");

    expect(readEmail(emailData)).toEqual({ email: "explorer@example.com" });
    expect(readPassword(passwordData)).toEqual({ password: "Vilnius42" });
  });

  it("associates invalid values with their fields", () => {
    const data = new FormData();
    data.set("email", "not-an-email");
    data.set("password", "short");
    data.set("confirmPassword", "different");
    data.set("displayName", " ");

    expect(readEmail(data).error?.fieldErrors?.email).toBeTruthy();
    expect(readPassword(data, { confirm: true }).error?.fieldErrors).toEqual({
      confirmPassword: "The passwords do not match.",
      password: "Use at least 8 characters with a letter and a number.",
    });
    expect(readDisplayName(data).error?.fieldErrors?.displayName).toBeTruthy();
  });

  it("requires a matching confirmation", () => {
    const data = new FormData();
    data.set("password", "CityWalk42");
    data.set("confirmPassword", "CityWalk43");

    expect(readPassword(data, { confirm: true }).error?.fieldErrors).toEqual({
      confirmPassword: "The passwords do not match.",
    });
  });
});
