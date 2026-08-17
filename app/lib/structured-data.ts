/**
 * Schema.org data for search engines. Recipes get proper Recipe markup so they
 * can turn up as rich results — with the original site credited as the author,
 * because these recipes are not ours.
 */

import { SITE, absoluteUrl } from "./site";
import type { Recipe } from "./types";

export type JsonLdData = Record<string, unknown>;

export function websiteJsonLd(): JsonLdData {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE.name,
    alternateName: `${SITE.name} — ${SITE.tagline}`,
    url: absoluteUrl("/"),
    description: SITE.description,
    inLanguage: "en",
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${absoluteUrl("/discover")}?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  };
}

export function recipeJsonLd(recipe: Recipe): JsonLdData {
  const ingredients = recipe.ingredients.map((item) =>
    [item.measure, item.name].filter(Boolean).join(" ").trim(),
  );

  return {
    "@context": "https://schema.org",
    "@type": "Recipe",
    name: recipe.title,
    url: absoluteUrl(`/recipe/${recipe.id}`),
    description: recipeDescription(recipe),
    inLanguage: "en",
    image: recipe.image ? [absoluteUrl(recipe.image)] : undefined,
    recipeCategory: recipe.category,
    recipeCuisine: recipe.cuisine,
    keywords: recipe.tags.length ? recipe.tags.join(", ") : undefined,
    recipeIngredient: ingredients,
    recipeInstructions: recipe.steps.map((text, index) => ({
      "@type": "HowToStep",
      position: index + 1,
      text,
    })),
    // Credit where it is due: the recipe came from somewhere else.
    author: recipe.sourceName
      ? { "@type": "Organization", name: recipe.sourceName, url: recipe.sourceUrl }
      : undefined,
    isBasedOn: recipe.sourceUrl,
    publisher: { "@type": "Organization", name: SITE.name, url: absoluteUrl("/") },
  };
}

export function breadcrumbJsonLd(trail: { name: string; path: string }[]): JsonLdData {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: trail.map((step, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: step.name,
      item: absoluteUrl(step.path),
    })),
  };
}

export function recipeListJsonLd(recipes: Recipe[]): JsonLdData {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `Recipes on the ${SITE.name} shelf`,
    numberOfItems: recipes.length,
    itemListElement: recipes.map((recipe, index) => ({
      "@type": "ListItem",
      position: index + 1,
      url: absoluteUrl(`/recipe/${recipe.id}`),
      name: recipe.title,
    })),
  };
}

/** One honest sentence about a recipe, reused for meta descriptions. */
export function recipeDescription(recipe: Recipe): string {
  const facts = [recipe.cuisine, recipe.category].filter(Boolean).join(" · ");
  const counts = `${recipe.ingredients.length} ingredients, ${recipe.steps.length} steps`;
  const source = recipe.sourceName ? ` From ${recipe.sourceName}.` : "";

  return `${recipe.title}${facts ? ` — ${facts}.` : "."} ${counts}, with a grocery list, batch scaling and step timers.${source}`;
}
