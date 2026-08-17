"use client";

import Link from "next/link";
import { useMemo } from "react";

import { AISLE_HUE } from "@/app/lib/aisles";
import { buildMarketList, buildRecipeLines, countPicked, type PlannedRecipe } from "@/app/lib/market";
import { randomRecipe } from "@/app/lib/recipes";
import { usePantry } from "@/app/lib/store";
import { FoodPhoto } from "./food-photo";
import { RecipeCard } from "./recipe-card";

function BatchStepper({ recipeId, batches }: { recipeId: string; batches: number }) {
  const { setBatches } = usePantry();

  return (
    <div className="stepper" role="group" aria-label="Batches to cook">
      <button
        type="button"
        onClick={() => setBatches(recipeId, batches - 1)}
        disabled={batches <= 1}
        aria-label="Cook fewer batches"
      >
        −
      </button>
      <span>
        {batches} <small>{batches === 1 ? "batch" : "batches"}</small>
      </span>
      <button type="button" onClick={() => setBatches(recipeId, batches + 1)} aria-label="Cook more batches">
        +
      </button>
    </div>
  );
}

function Featured({ entry }: { entry: PlannedRecipe }) {
  const { removeRecipe } = usePantry();
  const { recipe, batches } = entry;
  const lines = useMemo(() => buildRecipeLines(entry), [entry]);
  const preview = lines.slice(0, 9);

  return (
    <section className="featured" aria-labelledby="featured-title">
      <Link className="featured__photo" href={`/recipe/${recipe.id}`} aria-label={`Open ${recipe.title}`}>
        <FoodPhoto
          src={recipe.image}
          blurDataURL={recipe.blurDataURL}
          alt={recipe.title}
          sizes="(max-width: 900px) 92vw, 520px"
          eager
        />
        <span className="featured__stamp">cooking next</span>
      </Link>

      <div className="featured__body">
        <p className="eyebrow">{[recipe.cuisine, recipe.category].filter(Boolean).join(" · ") || "Your recipe"}</p>
        <h2 id="featured-title">
          <Link href={`/recipe/${recipe.id}`}>{recipe.title}</Link>
        </h2>
        <p className="featured__facts">
          {recipe.ingredients.length} ingredients · {recipe.steps.length} steps
          {recipe.time ? ` · ${recipe.time}` : ""}
          {recipe.servings ? ` · ${recipe.servings}` : ""}
        </p>

        <ul className="glance">
          {preview.map((line) => (
            <li key={line.key}>
              <i style={{ background: `hsl(${AISLE_HUE[line.aisle]})` }} aria-hidden="true" />
              <span>{line.label}</span>
              <b>{line.amount}</b>
            </li>
          ))}
          {lines.length > preview.length ? (
            <li className="glance__more">
              <Link href={`/recipe/${recipe.id}`}>+{lines.length - preview.length} more</Link>
            </li>
          ) : null}
        </ul>

        <div className="featured__actions">
          <Link className="button button--solid" href={`/recipe/${recipe.id}`}>
            Cook this<span aria-hidden="true"> →</span>
          </Link>
          <BatchStepper recipeId={recipe.id} batches={batches} />
          <button type="button" className="text-link" onClick={() => removeRecipe(recipe.id)}>
            Take off the menu
          </button>
        </div>
      </div>
    </section>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div className="stat">
      <strong>{value}</strong>
      <span>{label}</span>
    </div>
  );
}

/** The home page: what you are cooking, front and centre. */
export function MenuBoard() {
  const { planned, hydrated, state, addRecipe, cookNext, removeRecipe, plannedIds } = usePantry();

  const lines = useMemo(() => buildMarketList(planned), [planned]);
  const picked = countPicked(lines, state.picked);
  const aisles = new Set(lines.map((line) => line.aisle)).size;
  const nextUp = lines.filter((line) => !state.picked.includes(line.key)).slice(0, 6);
  const [featured, ...rest] = planned;

  if (!hydrated) {
    return (
      <div className="loading" role="status">
        Setting the table…
      </div>
    );
  }

  return (
    <div className="board">
      <header className="board__head">
        <div>
          <p className="eyebrow">YOUR MENU · THIS WEEK</p>
          <h1>
            On the <em>menu</em>
          </h1>
          <p className="board__lede">
            {planned.length
              ? `${planned.length} ${planned.length === 1 ? "recipe" : "recipes"} lined up, and every ingredient they need is already on your market list.`
              : "Nothing on the menu yet. Find something to cook and its groceries will gather themselves."}
          </p>
        </div>
        <div className="board__head-actions">
          <Link className="button button--solid" href="/discover">
            Find a recipe<span aria-hidden="true"> →</span>
          </Link>
          <button
            type="button"
            className="button"
            onClick={() => addRecipe(randomRecipe(plannedIds))}
          >
            Surprise me
          </button>
        </div>
      </header>

      {planned.length ? (
        <>
          <section className="stats" aria-label="This week at a glance">
            <Stat value={String(planned.length)} label={planned.length === 1 ? "recipe on the menu" : "recipes on the menu"} />
            <Stat value={String(lines.length)} label="things to buy" />
            <Stat value={`${picked}/${lines.length}`} label="already picked up" />
            <Stat value={String(aisles)} label={aisles === 1 ? "aisle to visit" : "aisles to visit"} />
          </section>

          <Featured entry={featured} />

          {rest.length ? (
            <section className="board__section" aria-labelledby="also-heading">
              <div className="section-head">
                <div>
                  <p className="eyebrow">STILL TO COME</p>
                  <h2 id="also-heading">Also this week</h2>
                </div>
                <span className="section-head__note">
                  {rest.length} {rest.length === 1 ? "recipe" : "recipes"} waiting
                </span>
              </div>

              <div className="grid">
                {rest.map(({ recipe, batches }) => (
                  <div className="grid__item" key={recipe.id}>
                    <RecipeCard recipe={recipe} />
                    <div className="grid__item-tools">
                      <BatchStepper recipeId={recipe.id} batches={batches} />
                      <button type="button" className="text-link" onClick={() => cookNext(recipe.id)}>
                        Cook next
                      </button>
                      <button
                        type="button"
                        className="text-link text-link--quiet"
                        onClick={() => removeRecipe(recipe.id)}
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          <section className="market-peek" aria-labelledby="peek-heading">
            <div className="section-head">
              <div>
                <p className="eyebrow">THE PANTRY RUN</p>
                <h2 id="peek-heading">Next off the shelf</h2>
              </div>
              <Link className="text-link" href="/market">
                Open the market list<span aria-hidden="true"> →</span>
              </Link>
            </div>

            {nextUp.length ? (
              <ul className="peek-list">
                {nextUp.map((line) => (
                  <li key={line.key}>
                    <i style={{ background: `hsl(${AISLE_HUE[line.aisle]})` }} aria-hidden="true" />
                    <span>{line.label}</span>
                    <b>{line.amount}</b>
                    <small>{line.aisle}</small>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="empty-note">Everything on the list is picked up. Time to cook.</p>
            )}
          </section>
        </>
      ) : (
        <section className="empty">
          <div className="empty__art" aria-hidden="true">
            <span>✦</span>
          </div>
          <h2>An empty menu is a fresh start</h2>
          <p>
            Search the shelf for something to cook, paste a recipe from anywhere on the web, or let the pantry pick for
            you.
          </p>
          <div className="empty__actions">
            <Link className="button button--solid" href="/discover">
              Browse recipes
            </Link>
            <button type="button" className="button" onClick={() => addRecipe(randomRecipe())}>
              Surprise me
            </button>
            <Link className="text-link" href="/discover#import">
              Import from a website
            </Link>
          </div>
        </section>
      )}
    </div>
  );
}
