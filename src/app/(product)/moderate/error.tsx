"use client";

import { CommunityRouteError } from "@/features/community/community-ui";

export default function Error({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return <CommunityRouteError reset={reset} />;
}
