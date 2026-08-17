import type { MetadataRoute } from "next";

import { libraryRecipes } from "./lib/recipes";
import { absoluteUrl } from "./lib/site";

/**
 * Every page a crawler can usefully read: the three sections, plus a page for
 * each recipe on the shelf. Imported recipes live only in someone's browser, so
 * they are not listed here.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const sections: MetadataRoute.Sitemap = [
    { url: absoluteUrl("/"), changeFrequency: "daily", priority: 1 },
    { url: absoluteUrl("/discover"), changeFrequency: "weekly", priority: 0.9 },
    { url: absoluteUrl("/market"), changeFrequency: "daily", priority: 0.6 },
  ];

  const recipes: MetadataRoute.Sitemap = libraryRecipes.map((recipe) => ({
    url: absoluteUrl(`/recipe/${recipe.id}`),
    changeFrequency: "monthly",
    priority: 0.8,
  }));

  return [...sections, ...recipes];
}
