import { getSafeReturnPath } from "@/features/auth/safe-return-path";

export function saveSignInHref(returnTo: string): string {
  const safe = new URL(getSafeReturnPath(returnTo), "https://internal.invalid");
  safe.searchParams.set("save", "ready");
  return `/sign-in?returnTo=${encodeURIComponent(`${safe.pathname}${safe.search}`)}`;
}
