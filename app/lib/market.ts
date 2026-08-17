import { AISLE_HUE, AISLE_ORDER, aisleFor, isTapWater } from "./aisles";
import { addMeasure, emptyTotals, formatTotals, normalizeName, usefulNotes, type MeasureTotals } from "./measures";
import type { GroupMode, MarketGroup, MarketLine, Recipe } from "./types";

export type PlannedRecipe = {
  recipe: Recipe;
  batches: number;
};

type Draft = {
  key: string;
  labels: Map<string, number>;
  totals: MeasureTotals;
  from: Map<string, string>;
};

function collect(planned: PlannedRecipe[]): Draft[] {
  const drafts = new Map<string, Draft>();

  for (const { recipe, batches } of planned) {
    for (const ingredient of recipe.ingredients) {
      if (isTapWater(ingredient.name)) continue;

      const key = normalizeName(ingredient.name);
      if (!key) continue;

      const draft = drafts.get(key) ?? { key, labels: new Map(), totals: emptyTotals(), from: new Map() };
      draft.labels.set(ingredient.name, (draft.labels.get(ingredient.name) ?? 0) + 1);
      draft.from.set(recipe.id, recipe.title);
      addMeasure(draft.totals, ingredient.measure, batches);
      drafts.set(key, draft);
    }
  }

  return Array.from(drafts.values());
}

/**
 * Sources disagree on wording, so the plainest spelling wins: shortest first,
 * then whichever appeared most often. "Garlic" beats "Garlic cloves crushed".
 */
function bestLabel(labels: Map<string, number>): string {
  const [label] = Array.from(labels.entries()).sort(
    (a, b) => a[0].length - b[0].length || b[1] - a[1] || a[0].localeCompare(b[0]),
  )[0];
  return label.charAt(0).toUpperCase() + label.slice(1);
}

function toLine(draft: Draft, metric: boolean): MarketLine {
  const amount = formatTotals(draft.totals, metric);
  const notes = usefulNotes(draft.totals);

  return {
    key: draft.key,
    label: bestLabel(draft.labels),
    aisle: aisleFor(draft.key),
    // Some ingredients only ever say "to taste" — that becomes the amount.
    amount: amount || notes || "",
    hint: amount ? notes : undefined,
    from: Array.from(draft.from.entries()).map(([recipeId, title]) => ({ recipeId, title })),
  };
}

function byAisleThenName(a: MarketLine, b: MarketLine): number {
  const aisle = AISLE_ORDER.indexOf(a.aisle) - AISLE_ORDER.indexOf(b.aisle);
  return aisle !== 0 ? aisle : a.label.localeCompare(b.label);
}

/**
 * Everything on the menu, merged into one shopping list: the same ingredient
 * from three recipes becomes one line with the amounts added together.
 */
export function buildMarketList(planned: PlannedRecipe[], metric = false): MarketLine[] {
  return collect(planned)
    .map((draft) => toLine(draft, metric))
    .sort(byAisleThenName);
}

/** The same lines, but for a single recipe, at that recipe's batch count. */
export function buildRecipeLines(planned: PlannedRecipe, metric = false): MarketLine[] {
  return collect([planned])
    .map((draft) => toLine(draft, metric))
    .sort(byAisleThenName);
}

export function groupMarketList(planned: PlannedRecipe[], mode: GroupMode, metric = false): MarketGroup[] {
  if (mode === "recipe") {
    return planned
      .map(({ recipe, batches }) => ({
        id: recipe.id,
        title: recipe.title,
        subtitle: batches > 1 ? `${batches} batches` : undefined,
        lines: buildRecipeLines({ recipe, batches }, metric),
      }))
      .filter((group) => group.lines.length > 0);
  }

  const lines = buildMarketList(planned, metric);

  if (mode === "az") {
    return [
      {
        id: "all",
        title: "Everything, A to Z",
        subtitle: `${lines.length} ${lines.length === 1 ? "item" : "items"}`,
        lines: [...lines].sort((a, b) => a.label.localeCompare(b.label)),
      },
    ];
  }

  return AISLE_ORDER.map((aisle) => ({
    id: aisle,
    title: aisle,
    hue: AISLE_HUE[aisle],
    lines: lines.filter((line) => line.aisle === aisle),
  })).filter((group) => group.lines.length > 0);
}

export function countPicked(lines: MarketLine[], picked: string[]): number {
  const pickedSet = new Set(picked);
  return lines.filter((line) => pickedSet.has(line.key)).length;
}

/** The market list as plain text, for the copy-to-clipboard button. */
export function marketListText(groups: MarketGroup[]): string {
  return groups
    .map((group) => {
      const lines = group.lines.map((line) => `- ${line.label}${line.amount ? ` — ${line.amount}` : ""}`);
      return [`${group.title}`, ...lines].join("\n");
    })
    .join("\n\n");
}
