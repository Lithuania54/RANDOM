import type { Metadata } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";

import "mapbox-gl/dist/mapbox-gl.css";
import { AuthSessionSync } from "@/features/auth/auth-session-sync";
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
  title: "Near / Elsewhere — Vilnius",
  description: "A Vilnius-first geographic discovery prototype.",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  const authEnabled = Boolean(getSupabasePublicConfig());
  return (
    <html lang="en" className={`${displayFont.variable} ${interfaceFont.variable}`}>
      <body>
        <AuthSessionSync enabled={authEnabled} />
        {children}
      </body>
    </html>
  );
}
