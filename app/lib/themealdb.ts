/**
 * Live recipe search. The built-in library is what the app searches instantly;
 * this reaches out to TheMealDB — the same free source the library was built
 * from — so a search can go beyond the shelf.
 */

import type { Recipe } from "./types";

const API = "https://www.themealdb.com/api/json/v1/1";
const TIMEOUT_MS = 8_000;
/** Ingredient-only searches come back as stubs, so a few get looked up. */
const LOOKUP_LIMIT = 8;

type Meal = Record<string, string | null>;

function tidy(value: string | null | undefined): string {
  return (value ?? "").replace(/\r/g, "").replace(/[ \t]+/g, " ").trim();
}

function toSteps(instructions: string): string[] {
  return instructions
    .replace(/\r\n/g, "\n")
    .split(/\n+/)
    .map((step) => step.replace(/^\s*(?:STEP\s*\d+[.:)]?|\d+[.):]|[-–•*])\s*/i, "").trim())
    .filter((step) => step.length > 1);
}

export function mealToRecipe(meal: Meal): Recipe | null {
  const title = tidy(meal.strMeal);
  const id = tidy(meal.idMeal);
  if (!title || !id) return null;

  const ingredients = [];
  for (let index = 1; index <= 20; index += 1) {
    const name = tidy(meal[`strIngredient${index}`]);
    if (name) ingredients.push({ name, measure: tidy(meal[`strMeasure${index}`]) });
  }

  const source = tidy(meal.strSource);

  return {
    // Same id scheme as the library, so a web result you already have on the
    // shelf is recognised rather than duplicated.
    id: `mdb-${id}`,
    title,
    origin: "web",
    ingredients,
    steps: toSteps(tidy(meal.strInstructions)),
    tags: tidy(meal.strTags)
      .split(",")
      .map((tag) => tidy(tag).replace(/([a-z])([A-Z])/g, "$1 $2"))
      .filter(Boolean),
    image: tidy(meal.strMealThumb) || undefined,
    category: tidy(meal.strCategory) || undefined,
    cuisine: tidy(meal.strArea) || undefined,
    sourceName: source ? new URL(source).hostname.replace(/^www\./, "") : "themealdb.com",
    sourceUrl: source || `https://www.themealdb.com/meal/${id}`,
    video: tidy(meal.strYoutube) || undefined,
  };
}

async function get(path: string): Promise<{ meals: Meal[] | null }> {
  const response = await fetch(`${API}/${path}`, {
    signal: AbortSignal.timeout(TIMEOUT_MS),
    headers: { Accept: "application/json" },
    // The upstream data barely changes; an hour of caching keeps typing quick.
    next: { revalidate: 3600 },
  });

  if (!response.ok) throw new Error(`recipe search is unavailable (${response.status})`);
  return (await response.json()) as { meals: Meal[] | null };
}

function dedupe(recipes: Recipe[]): Recipe[] {
  const seen = new Set<string>();
  return recipes.filter((recipe) => !seen.has(recipe.id) && seen.add(recipe.id));
}

/** Searches by dish name, then by ingredient if the name found nothing. */
export async function searchTheMealDb(query: string): Promise<Recipe[]> {
  const term = encodeURIComponent(query.trim());
  const byName = await get(`search.php?s=${term}`);
  const named = (byName.meals ?? []).map(mealToRecipe).filter((recipe): recipe is Recipe => recipe !== null);
  if (named.length) return dedupe(named);

  const byIngredient = await get(`filter.php?i=${term}`);
  const stubs = (byIngredient.meals ?? []).slice(0, LOOKUP_LIMIT);
  const looked = await Promise.all(
    stubs.map(async (stub) => {
      try {
        const detail = await get(`lookup.php?i=${encodeURIComponent(tidy(stub.idMeal))}`);
        return detail.meals?.[0] ? mealToRecipe(detail.meals[0]) : null;
      } catch {
        return null;
      }
    }),
  );

  return dedupe(looked.filter((recipe): recipe is Recipe => recipe !== null));
}

/** One recipe by its `mdb-…` id, for opening a web result's own page. */
export async function lookupTheMealDb(id: string): Promise<Recipe | null> {
  const numeric = id.replace(/^mdb-/, "");
  if (!/^\d+$/.test(numeric)) return null;

  const detail = await get(`lookup.php?i=${numeric}`);
  return detail.meals?.[0] ? mealToRecipe(detail.meals[0]) : null;
}
