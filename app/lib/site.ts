import type { Metadata } from "next";

/**
 * One place for the facts search engines need: where the site lives, what it is
 * called, and how each page describes itself.
 *
 * Set NEXT_PUBLIC_SITE_URL to the real domain before deploying — canonical
 * links, sitemap entries and social card images are all built from it.
 */

const FALLBACK_URL = "http://localhost:3000";

export const SITE = {
  name: "Saffron",
  tagline: "A recipe pantry",
  url: (process.env.NEXT_PUBLIC_SITE_URL ?? FALLBACK_URL).replace(/\/$/, ""),
  description:
    "Keep the recipes you actually cook, search a shelf full of them, and let the grocery list build itself.",
  locale: "en_GB",
} as const;

export function absoluteUrl(path = "/"): string {
  return new URL(path, `${SITE.url}/`).toString();
}

/** A photo to hand social cards, so links never unfurl blank. */
export const SITE_IMAGE = "/food/paella.jpg";

type OpenGraphInput = {
  url: string;
  title: string;
  description: string;
  image?: string;
  imageAlt?: string;
  type?: "website" | "article";
};

/**
 * Open Graph tags for one page. Next.js replaces the layout's openGraph object
 * rather than merging into it, so the site name and locale are repeated here.
 */
export function pageOpenGraph(input: OpenGraphInput): NonNullable<Metadata["openGraph"]> {
  const { url, title, description, image = SITE_IMAGE, imageAlt, type = "website" } = input;
  const shared = {
    siteName: SITE.name,
    locale: SITE.locale,
    url,
    title,
    description,
    images: [{ url: image, width: 760, height: 760, alt: imageAlt ?? title }],
  };

  return type === "article" ? { ...shared, type: "article" } : { ...shared, type: "website" };
}
