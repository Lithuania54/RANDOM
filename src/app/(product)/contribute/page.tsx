import { requireCurrentAccount } from "@/features/auth/authorization";
import { CommunityHomeView } from "@/features/community/community-ui";
import { loadCommunityHome } from "@/features/community/community-server";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function ContributePage() {
  const account = await requireCurrentAccount("/contribute");
  return (
    <CommunityHomeView
      home={await loadCommunityHome()}
      accountDisplayName={account.displayName}
    />
  );
}
