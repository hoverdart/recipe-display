import type { Metadata } from "next";
import { DM_Mono, DM_Sans, Playfair_Display } from "next/font/google";

import { AppShell } from "./components/app-shell";
import { PantryProvider } from "./lib/store";
import "./globals.css";

const sans = DM_Sans({ subsets: ["latin"], variable: "--font-sans", display: "swap" });
const serif = Playfair_Display({ subsets: ["latin"], variable: "--font-serif", display: "swap" });
const mono = DM_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-mono", display: "swap" });

export const metadata: Metadata = {
  title: {
    default: "Saffron · your recipe pantry",
    template: "%s · Saffron",
  },
  description:
    "Keep the recipes you cook, search a pantry full of them, and let the market list gather itself.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${sans.variable} ${serif.variable} ${mono.variable}`}>
      <body>
        <PantryProvider>
          <AppShell>{children}</AppShell>
        </PantryProvider>
      </body>
    </html>
  );
}
