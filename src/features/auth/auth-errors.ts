import type { AuthFormState } from "@/features/auth/auth-contract";

interface AuthErrorShape {
  code?: string;
  name?: string;
  status?: number;
}

function shapeOf(error: unknown): AuthErrorShape {
  if (!error || typeof error !== "object") return {};
  const candidate = error as Record<string, unknown>;
  return {
    code: typeof candidate.code === "string" ? candidate.code : undefined,
    name: typeof candidate.name === "string" ? candidate.name : undefined,
    status: typeof candidate.status === "number" ? candidate.status : undefined,
  };
}

export function reportAuthDiagnostic(context: string, error: unknown) {
  if (process.env.NODE_ENV === "production") return;
  const { code, name, status } = shapeOf(error);
  console.error("Authentication operation failed.", { context, code, name, status });
}

export function authErrorState(
  error: unknown,
  context: "sign-in" | "sign-up" | "recovery" | "password",
): AuthFormState {
  const { code, status } = shapeOf(error);
  const normalizedCode = code?.toLowerCase() ?? "";

  if (status === 429 || normalizedCode.includes("rate_limit")) {
    return {
      status: "error",
      message: "Too many attempts. Wait a moment, then try again.",
    };
  }
  if (context === "sign-in" && normalizedCode === "invalid_credentials") {
    return { status: "error", message: "Email or password was not accepted." };
  }
  if (context === "sign-up" && normalizedCode.includes("weak_password")) {
    return {
      status: "error",
      fieldErrors: {
        password: "Use at least 8 characters with a letter and a number.",
      },
    };
  }
  if (context === "sign-up" && normalizedCode.includes("email")) {
    return {
      status: "error",
      fieldErrors: { email: "Check the email address and try again." },
    };
  }
  if (context === "password" && normalizedCode.includes("same_password")) {
    return {
      status: "error",
      message: "Choose a password you have not used for this account.",
    };
  }
  if (status === 0 || (typeof status === "number" && status >= 500)) {
    return {
      status: "error",
      message: "Authentication is temporarily unavailable. Try again shortly.",
    };
  }
  return {
    status: "error",
    message:
      context === "recovery"
        ? "We could not send the recovery email. Try again shortly."
        : "We could not complete that request. Check the details and try again.",
  };
}

export function isAccountExistenceError(error: unknown): boolean {
  const { code } = shapeOf(error);
  return code === "user_already_exists" || code === "email_exists";
}

export function recoveryLinkFailure(
  errorCode: string | null,
): "expired-link" | "invalid-link" {
  return errorCode?.toLowerCase().includes("expired") ? "expired-link" : "invalid-link";
}
