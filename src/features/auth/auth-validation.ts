import type { AuthFormState } from "@/features/auth/auth-contract";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function valueFrom(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

export function readEmail(
  formData: FormData,
): { email: string; error?: never } | { email?: never; error: AuthFormState } {
  const email = valueFrom(formData, "email").toLowerCase();
  if (!email || email.length > 254 || !EMAIL_PATTERN.test(email)) {
    return {
      error: {
        status: "error",
        fieldErrors: { email: "Enter a valid email address." },
      },
    };
  }
  return { email };
}

export function readPassword(
  formData: FormData,
  options: { confirm?: boolean } = {},
): { password: string; error?: never } | { password?: never; error: AuthFormState } {
  const passwordValue = formData.get("password");
  const password = typeof passwordValue === "string" ? passwordValue : "";
  const fieldErrors: AuthFormState["fieldErrors"] = {};

  if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    fieldErrors.password = "Use at least 8 characters with a letter and a number.";
  }

  if (options.confirm) {
    const confirmation = formData.get("confirmPassword");
    if (typeof confirmation !== "string" || confirmation !== password) {
      fieldErrors.confirmPassword = "The passwords do not match.";
    }
  }

  if (Object.keys(fieldErrors).length) {
    return { error: { status: "error", fieldErrors } };
  }
  return { password };
}

export function readDisplayName(
  formData: FormData,
): { displayName: string; error?: never } | { displayName?: never; error: AuthFormState } {
  const displayName = valueFrom(formData, "displayName");
  if (!displayName || displayName.length > 80) {
    return {
      error: {
        status: "error",
        fieldErrors: { displayName: "Use a name between 1 and 80 characters." },
      },
    };
  }
  return { displayName };
}
