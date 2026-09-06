import { ModerationQueueView } from "@/features/community/community-ui";
import {
  loadModerationQueue,
  requireModerator,
} from "@/features/community/community-server";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function ModeratePage() {
  await requireModerator("/moderate");
  return <ModerationQueueView queue={await loadModerationQueue()} />;
}
