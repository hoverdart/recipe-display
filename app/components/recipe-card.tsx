"use client";

import Link from "next/link";

import { usePantry } from "@/app/lib/store";
import type { Recipe } from "@/app/lib/types";
import { FoodPhoto } from "./food-photo";

const CARD_SIZES = "(max-width: 700px) 92vw, (max-width: 1100px) 44vw, 300px";

const ORIGIN_LABEL: Record<Recipe["origin"], string | null> = {
  library: null,
  web: "found online",
  import: "your import",
};

type Props = {
  recipe: Recipe;
  /** Which fields the search matched, shown under the title. */
  reasons?: string[];
  eager?: boolean;
};

export function RecipeCard({ recipe, reasons, eager }: Props) {
  const { isPlanned, addRecipe, removeRecipe } = usePantry();
  const planned = isPlanned(recipe.id);
  const badge = ORIGIN_LABEL[recipe.origin];

  return (
    <article className={planned ? "card card--planned" : "card"}>
      <Link className="card__photo" href={`/recipe/${recipe.id}`} tabIndex={-1} aria-hidden="true">
        <FoodPhoto
          src={recipe.image}
          blurDataURL={recipe.blurDataURL}
          alt=""
          sizes={CARD_SIZES}
          eager={eager}
        />
        {badge ? <span className="card__badge">{badge}</span> : null}
        {planned ? <span className="card__flag">on the menu</span> : null}
      </Link>

      <div className="card__body">
        <p className="card__kicker">{[recipe.cuisine, recipe.category].filter(Boolean).join(" · ") || recipe.sourceName}</p>
        <h3 className="card__title">
          <Link href={`/recipe/${recipe.id}`}>{recipe.title}</Link>
        </h3>
        <p className="card__facts">
          {recipe.ingredients.length} ingredients
          {recipe.steps.length ? ` · ${recipe.steps.length} steps` : ""}
          {recipe.time ? ` · ${recipe.time}` : ""}
        </p>
        {reasons?.length ? <p className="card__match">matched in {reasons.join(", ")}</p> : null}
      </div>

      <div className="card__actions">
        <button
          type="button"
          className={planned ? "chip-button chip-button--on" : "chip-button"}
          onClick={() => (planned ? removeRecipe(recipe.id) : addRecipe(recipe))}
        >
          {planned ? "On the menu" : "Add to menu"}
          <span aria-hidden="true">{planned ? "✓" : "+"}</span>
        </button>
        <Link className="text-link" href={`/recipe/${recipe.id}`}>
          Open<span aria-hidden="true"> →</span>
        </Link>
      </div>
    </article>
  );
}
