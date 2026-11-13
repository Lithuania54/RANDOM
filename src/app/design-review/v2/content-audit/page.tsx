import { notFound } from "next/navigation";

import { V2ContentAudit } from "@/features/design-redesign-v2/v2-content-audit";

export default function V2ContentAuditPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return <V2ContentAudit />;
}
