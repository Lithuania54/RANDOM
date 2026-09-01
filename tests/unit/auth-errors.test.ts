import { describe, expect, it } from "vitest";

import {
  authErrorState,
  isAccountExistenceError,
  recoveryLinkFailure,
} from "@/features/auth/auth-errors";

describe("auth error presentation", () => {
  it("maps invalid credentials without returning the provider message", () => {
    expect(
      authErrorState(
        { code: "invalid_credentials", message: "provider detail", status: 400 },
        "sign-in",
      ),
    ).toEqual({ status: "error", message: "Email or password was not accepted." });
  });

  it("maps rate limits and temporary outages to intentional states", () => {
    expect(
      authErrorState({ code: "over_email_send_rate_limit", status: 429 }, "recovery"),
    ).toMatchObject({ message: expect.stringContaining("Too many") });
    expect(authErrorState({ status: 503 }, "sign-in")).toMatchObject({
      message: expect.stringContaining("temporarily unavailable"),
    });
  });

  it("classifies non-disclosing signup and callback failures", () => {
    expect(isAccountExistenceError({ code: "user_already_exists" })).toBe(true);
    expect(recoveryLinkFailure("otp_expired")).toBe("expired-link");
    expect(recoveryLinkFailure("flow_state_not_found")).toBe("invalid-link");
  });
});
