import { library } from "./library";
import type { LibraryRecipe, Recipe } from "./types";

/** The built-in library, in the shape every screen renders. */
export function fromLibrary(entry: LibraryRecipe): Recipe {
  return {
    id: entry.id,
    title: entry.title,
    origin: "library",
    ingredients: entry.ingredients,
    steps: entry.steps,
    tags: entry.tags,
    image: entry.image,
    blurDataURL: entry.blurDataURL,
    category: entry.category,
    cuisine: entry.cuisine,
    sourceName: entry.sourceName,
    sourceUrl: entry.sourceUrl,
    video: entry.video,
  };
}

export const libraryRecipes: Recipe[] = library.map(fromLibrary);

const byId = new Map(libraryRecipes.map((recipe) => [recipe.id, recipe]));

export function findLibraryRecipe(id: string): Recipe | undefined {
  return byId.get(id);
}

function facet(values: (string | undefined)[]): string[] {
  return Array.from(new Set(values.filter((value): value is string => Boolean(value)))).sort((a, b) => a.localeCompare(b));
}

export const CATEGORIES = facet(libraryRecipes.map((recipe) => recipe.category));
export const CUISINES = facet(libraryRecipes.map((recipe) => recipe.cuisine));
export const TAGS = facet(libraryRecipes.flatMap((recipe) => recipe.tags));

/** Ingredient-led shortcuts under the search box. */
export const QUICK_SEARCHES = ["chicken", "tomatoes", "one pan", "prawns", "chocolate", "lentils", "vegetarian"];

/** Something to cook when you cannot decide. Never repeats what you have. */
export function randomRecipe(excludeIds: string[] = []): Recipe {
  const pool = libraryRecipes.filter((recipe) => !excludeIds.includes(recipe.id));
  const from = pool.length ? pool : libraryRecipes;
  return from[Math.floor(Math.random() * from.length)];
}

/** A short, honest summary line: only facts the source actually gave us. */
export function recipeFacts(recipe: Recipe): string[] {
  return [
    recipe.time,
    recipe.servings,
    recipe.cuisine,
    recipe.category,
    `${recipe.ingredients.length} ingredients`,
    recipe.steps.length ? `${recipe.steps.length} steps` : undefined,
  ].filter((fact): fact is string => Boolean(fact));
}
