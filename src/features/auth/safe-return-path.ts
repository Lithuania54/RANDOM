const BLOCKED_AUTH_PATHS = [
  "/sign-in",
  "/sign-up",
  "/forgot-password",
  "/reset-password",
  "/auth/",
];

export function getSafeReturnPath(
  candidate: string | null | undefined,
  fallback = "/explore",
): string {
  if (!candidate || candidate.length > 1024) return fallback;
  if (!candidate.startsWith("/") || candidate.startsWith("//")) return fallback;
  if (candidate.includes("\\") || /[\u0000-\u001f\u007f]/.test(candidate)) return fallback;

  try {
    const parsed = new URL(candidate, "https://internal.invalid");
    if (parsed.origin !== "https://internal.invalid") return fallback;
    if (BLOCKED_AUTH_PATHS.some((path) => parsed.pathname.startsWith(path))) {
      return fallback;
    }
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return fallback;
  }
}
