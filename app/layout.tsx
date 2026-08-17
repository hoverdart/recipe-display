import type { Metadata, Viewport } from "next";
import { DM_Mono, DM_Sans, Playfair_Display } from "next/font/google";

import { AppShell } from "./components/app-shell";
import { PantryProvider } from "./lib/store";
import { SITE, SITE_IMAGE, absoluteUrl } from "./lib/site";
// This deliberately named entry gives the UI stylesheet its own stable asset
// identity, so a deployment cannot pair new markup with a cached old theme.
import "./saffron.css";

const sans = DM_Sans({ subsets: ["latin"], variable: "--font-sans", display: "swap" });
const serif = Playfair_Display({ subsets: ["latin"], variable: "--font-serif", display: "swap" });
const mono = DM_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-mono", display: "swap" });

export const metadata: Metadata = {
  // Every canonical, social image and sitemap URL is resolved against this.
  metadataBase: new URL(SITE.url),
  title: {
    default: `${SITE.name} · ${SITE.tagline.toLowerCase()}`,
    template: `%s · ${SITE.name}`,
  },
  description: SITE.description,
  applicationName: SITE.name,
  alternates: { canonical: "/" },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  openGraph: {
    type: "website",
    siteName: SITE.name,
    locale: SITE.locale,
    url: absoluteUrl("/"),
    title: `${SITE.name} · ${SITE.tagline.toLowerCase()}`,
    description: SITE.description,
    images: [{ url: SITE_IMAGE, width: 760, height: 760, alt: "A pan of paella" }],
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE.name} · ${SITE.tagline.toLowerCase()}`,
    description: SITE.description,
    images: [SITE_IMAGE],
  },
  category: "food",
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#f8f5ef",
  colorScheme: "light",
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
