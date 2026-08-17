import { singularize } from "./measures";
import type { Recipe } from "./types";

export type SortMode = "relevance" | "az";

export type SearchFilters = {
  query: string;
  category: string | null;
  cuisine: string | null;
  tag: string | null;
  sort: SortMode;
};

export type SearchHit = {
  recipe: Recipe;
  score: number;
  /** Which parts of the recipe matched, shown as "matched: ingredients". */
  reasons: string[];
};

export const EMPTY_FILTERS: SearchFilters = {
  query: "",
  category: null,
  cuisine: null,
  tag: null,
  sort: "relevance",
};

type Field = {
  name: string;
  weight: number;
  /** Singularised words, for whole-word and fuzzy matching. */
  words: string[];
  /** The whole field lowercased, for substring matching. */
  text: string;
};

const FIELD_WEIGHTS = { title: 10, tag: 5, category: 4, cuisine: 4, ingredient: 3, step: 1 } as const;

const indexCache = new WeakMap<Recipe, Field[]>();

export function tokenize(value: string): string[] {
  return value
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((token) => token.length > 1)
    .map(singularize);
}

function field(name: string, weight: number, value: string): Field {
  return { name, weight, words: tokenize(value), text: value.toLowerCase() };
}

function indexOf(recipe: Recipe): Field[] {
  const cached = indexCache.get(recipe);
  if (cached) return cached;

  const fields = [
    field("title", FIELD_WEIGHTS.title, recipe.title),
    field("category", FIELD_WEIGHTS.category, recipe.category ?? ""),
    field("cuisine", FIELD_WEIGHTS.cuisine, recipe.cuisine ?? ""),
    field("tag", FIELD_WEIGHTS.tag, recipe.tags.join(" ")),
    field("ingredient", FIELD_WEIGHTS.ingredient, recipe.ingredients.map((item) => item.name).join(" ")),
    field("step", FIELD_WEIGHTS.step, recipe.steps.join(" ")),
  ];

  indexCache.set(recipe, fields);
  return fields;
}

/** True when one edit (insert, delete or replace) turns a into b. */
function withinOneEdit(a: string, b: string): boolean {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1) return false;

  const [shorter, longer] = a.length <= b.length ? [a, b] : [b, a];
  let shortIndex = 0;
  let longIndex = 0;
  let edits = 0;

  while (shortIndex < shorter.length && longIndex < longer.length) {
    if (shorter[shortIndex] === longer[longIndex]) {
      shortIndex += 1;
      longIndex += 1;
      continue;
    }

    edits += 1;
    if (edits > 1) return false;
    if (shorter.length === longer.length) shortIndex += 1;
    longIndex += 1;
  }

  return true;
}

/** How well one search word matches one field: 0 when it does not. */
function matchStrength(token: string, target: Field): number {
  if (target.words.includes(token)) return 1;
  if (target.words.some((word) => word.startsWith(token))) return 0.75;
  if (target.text.includes(token)) return 0.5;
  // Only forgive typos in words long enough for a typo to be obvious.
  if (token.length >= 4 && target.words.some((word) => withinOneEdit(word, token))) return 0.35;
  return 0;
}

function scoreRecipe(recipe: Recipe, tokens: string[], phrase: string): SearchHit | null {
  const fields = indexOf(recipe);
  let score = 0;
  const reasons = new Set<string>();

  for (const token of tokens) {
    let best = 0;
    let bestField = "";

    for (const target of fields) {
      const strength = matchStrength(token, target) * target.weight;
      if (strength > best) {
        best = strength;
        bestField = target.name;
      }
    }

    // Every word has to land somewhere, so "green thai" cannot match on "green".
    if (best === 0) return null;

    score += best;
    reasons.add(bestField);
  }

  const title = fields[0].text;
  if (phrase.length > 2 && title.includes(phrase)) score += title.startsWith(phrase) ? 12 : 6;

  return { recipe, score, reasons: Array.from(reasons) };
}

/**
 * Ranked search across a recipe's title, cuisine, tags, ingredients and method,
 * with prefix matching, plural folding and one-typo tolerance.
 */
export function searchRecipes(recipes: Recipe[], filters: SearchFilters): SearchHit[] {
  const phrase = filters.query.trim().toLowerCase();
  const tokens = tokenize(filters.query);

  const filtered = recipes.filter(
    (recipe) =>
      (!filters.category || recipe.category === filters.category) &&
      (!filters.cuisine || recipe.cuisine === filters.cuisine) &&
      (!filters.tag || recipe.tags.includes(filters.tag)),
  );

  const hits = tokens.length
    ? filtered
        .map((recipe) => scoreRecipe(recipe, tokens, phrase))
        .filter((hit): hit is SearchHit => hit !== null)
    : filtered.map((recipe) => ({ recipe, score: 0, reasons: [] }));

  return hits.sort((a, b) =>
    filters.sort === "az" || !tokens.length
      ? a.recipe.title.localeCompare(b.recipe.title)
      : b.score - a.score || a.recipe.title.localeCompare(b.recipe.title),
  );
}

export function hasFilters(filters: SearchFilters): boolean {
  return Boolean(filters.query.trim() || filters.category || filters.cuisine || filters.tag);
}

/**
 * When a search finds nothing, offer the closest words we do know about so the
 * empty state can say "try tomatoes" instead of shrugging.
 */
export function suggestTerms(recipes: Recipe[], query: string, limit = 4): string[] {
  const tokens = tokenize(query);
  if (!tokens.length) return [];

  const vocabulary = new Map<string, number>();
  for (const recipe of recipes) {
    for (const word of [...tokenize(recipe.title), ...recipe.tags.map((tag) => tag.toLowerCase())]) {
      if (word.length > 3) vocabulary.set(word, (vocabulary.get(word) ?? 0) + 1);
    }
  }

  const near = Array.from(vocabulary.entries())
    .filter(([word]) => tokens.some((token) => withinOneEdit(word, token) || word.startsWith(token.slice(0, 3))))
    .sort((a, b) => b[1] - a[1])
    .map(([word]) => word);

  return Array.from(new Set(near)).slice(0, limit);
}
