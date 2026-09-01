import Link from "next/link";

import { AuthShell } from "@/features/auth/auth-shell";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const ERROR_COPY = {
  "expired-link": {
    title: "That link has expired.",
    introduction:
      "Request a new email and use its newest link. Older confirmation and recovery links cannot be reused.",
  },
  "invalid-link": {
    title: "That link cannot be used.",
    introduction:
      "The confirmation or recovery link is invalid, already used, or belongs to a different browser flow.",
  },
  unexpected: {
    title: "The route went quiet.",
    introduction:
      "Authentication could not complete. Return to sign in or request a fresh recovery link.",
  },
} as const;

interface AuthErrorPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function AuthErrorPage({ searchParams }: AuthErrorPageProps) {
  const params = await searchParams;
  const rawKind = Array.isArray(params.kind) ? params.kind[0] : params.kind;
  const kind =
    rawKind && rawKind in ERROR_COPY ? (rawKind as keyof typeof ERROR_COPY) : "unexpected";
  const copy = ERROR_COPY[kind];

  return (
    <AuthShell
      eyebrow="Authentication link"
      title={copy.title}
      introduction={copy.introduction}
      footer={
        <>
          <Link href="/sign-in">Return to sign in</Link>
          <Link href="/forgot-password">Request recovery</Link>
        </>
      }
    >
      <p role="alert">No account or token details have been exposed.</p>
    </AuthShell>
  );
}
