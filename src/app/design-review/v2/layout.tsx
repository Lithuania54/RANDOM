import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";

import { V2Shell } from "@/features/design-redesign-v2/v2-shell";

export const metadata: Metadata = {
  title: { absolute: "Vilnius · City guide" },
  robots: { index: false, follow: false },
};

export default async function V2Layout({ children }: { children: ReactNode }) {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <div>
      <V2Shell>{children}</V2Shell>
    </div>
  );
}
