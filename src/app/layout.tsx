import type { Metadata } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";

import "mapbox-gl/dist/mapbox-gl.css";
import { AuthSessionSync } from "@/features/auth/auth-session-sync";
import { WebVitalsReporter } from "@/features/observability/web-vitals-reporter";
import { getSupabasePublicConfig } from "@/lib/supabase/config";
import "@/styles/tokens.css";
import "./globals.css";

const displayFont = localFont({
  src: "../assets/fonts/instrument-serif-regular.ttf",
  weight: "400",
  variable: "--font-display",
  display: "swap",
  fallback: ["Georgia", "serif"],
});

const interfaceFont = localFont({
  src: "../assets/fonts/manrope-variable.ttf",
  weight: "200 800",
  variable: "--font-interface",
  display: "swap",
  fallback: ["Arial", "sans-serif"],
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  title: { default: "Near / Elsewhere — Vilnius", template: "%s — Near / Elsewhere" },
  description: "A Vilnius-first guide to places, local context, and authored routes.",
  alternates: { canonical: "/explore" },
  openGraph: {
    type: "website",
    title: "Near / Elsewhere — Vilnius",
    description: "A Vilnius-first guide to places, local context, and authored routes.",
    url: "/explore",
  },
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  const authEnabled = Boolean(getSupabasePublicConfig());
  return (
    <html lang="en" className={`${displayFont.variable} ${interfaceFont.variable}`}>
      <head>
        <link rel="preconnect" href="https://api.mapbox.com" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://events.mapbox.com" crossOrigin="anonymous" />
      </head>
      <body>
        <AuthSessionSync enabled={authEnabled} />
        <WebVitalsReporter />
        {children}
      </body>
    </html>
  );
}
