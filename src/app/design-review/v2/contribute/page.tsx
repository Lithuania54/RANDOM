import { notFound } from "next/navigation";

import { V2Contribute } from "@/features/design-redesign-v2/v2-contribute";

export default function V2ContributePage() {
  if (process.env.NODE_ENV === "production") notFound();
  return <V2Contribute />;
}
