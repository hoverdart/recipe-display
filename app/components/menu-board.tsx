"use client";

import Link from "next/link";
import { useMemo } from "react";

import { AISLE_HUE } from "@/app/lib/aisles";
import { buildMarketList, buildRecipeLines, countPicked, type PlannedRecipe } from "@/app/lib/market";
import { randomRecipe } from "@/app/lib/recipes";
import { usePantry } from "@/app/lib/store";
import { FoodPhoto } from "./food-photo";
import { Opening } from "./opening";
import { RecipeCard } from "./recipe-card";

function BatchStepper({ recipeId, batches, tone }: { recipeId: string; batches: number; tone?: "light" }) {
  const { setBatches } = usePantry();

  return (
    <div className={tone === "light" ? "stepper stepper--light" : "stepper"} role="group" aria-label="Batches to cook">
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

/** The big one: the recipe you are cooking next, photograph and all. */
function CookingNext({ entry }: { entry: PlannedRecipe }) {
  const { removeRecipe } = usePantry();
  const { recipe, batches } = entry;
  const lines = useMemo(() => buildRecipeLines(entry), [entry]);
  const preview = lines.slice(0, 7);

  return (
    <section className="hero featured" aria-labelledby="hero-title">
      <div className="hero__panel featured__body">
        <span className="hero__stamp featured__stamp">
          <i aria-hidden="true" /> Cooking next
        </span>
        <h2 id="hero-title">
          <Link href={`/recipe/${recipe.id}`}>{recipe.title}</Link>
        </h2>
        <p className="hero__facts featured__facts">
          {[recipe.cuisine, recipe.category, `${recipe.ingredients.length} ingredients`, `${recipe.steps.length} steps`, recipe.time]
            .filter(Boolean)
            .join(" · ")}
        </p>
        <div className="hero__actions featured__actions">
          <Link className="button button--saffron" href={`/recipe/${recipe.id}`}>
            Read the recipe<span aria-hidden="true">→</span>
          </Link>
          <BatchStepper recipeId={recipe.id} batches={batches} tone="light" />
          <button type="button" className="text-link text-link--light" onClick={() => removeRecipe(recipe.id)}>
            Take it off
          </button>
        </div>

        <aside className="hero__glance glance" aria-label="What it needs">
          <p className="hero__glance-title">What it needs</p>
          <ul>
            {preview.map((line) => (
              <li key={line.key}>
                <i style={{ background: `hsl(${AISLE_HUE[line.aisle]})` }} aria-hidden="true" />
                <span>{line.label}</span>
                <b>{line.amount}</b>
              </li>
            ))}
          </ul>
          {lines.length > preview.length ? (
            <Link className="hero__glance-more" href={`/recipe/${recipe.id}`}>
              +{lines.length - preview.length} more
            </Link>
          ) : null}
        </aside>
      </div>

      <div className="hero__media featured__photo">
        <FoodPhoto
          src={recipe.image}
          blurDataURL={recipe.blurDataURL}
          alt={recipe.title}
          sizes="(max-width: 820px) 100vw, 560px"
          className="hero__photo"
          eager
        />
        <div className="hero__scrim" aria-hidden="true" />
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

/** The home page: what I am cooking, front and centre. */
export function MenuBoard() {
  const { planned, hydrated, state, addRecipe, cookNext, removeRecipe, plannedIds } = usePantry();

  const lines = useMemo(() => buildMarketList(planned), [planned]);
  const picked = countPicked(lines, state.picked);
  const aisles = new Set(lines.map((line) => line.aisle)).size;
  const left = lines.filter((line) => !state.picked.includes(line.key));
  const [next, ...rest] = planned;

  if (!hydrated) return <Opening label="Opening the pantry…" />;

  return (
    <div className="board">
      <header className="board__head">
        <div>
          <p className="eyebrow">This week</p>
          <h1>
            What&apos;s <em>Cooking?</em>
          </h1>
          <p className="board__lede">
            {planned.length
              ? `${planned.length} ${planned.length === 1 ? "recipe" : "recipes"} lined up. Everything they need is already on the market list.`
              : "Nothing lined up yet. Pick a recipe and its groceries show up on the list by themselves."}
          </p>
        </div>
        <div className="board__head-actions">
          <Link className="button button--solid" href="/discover">
            Find something to cook<span aria-hidden="true">→</span>
          </Link>
          <button type="button" className="button" onClick={() => addRecipe(randomRecipe(plannedIds))}>
            Pick one for me
          </button>
        </div>
      </header>

      {planned.length ? (
        <>
          <CookingNext entry={next} />

          <section className="stats" aria-label="This week in numbers">
            <Stat value={String(planned.length)} label={planned.length === 1 ? "recipe lined up" : "recipes lined up"} />
            <Stat value={String(lines.length)} label="things to buy" />
            <Stat value={`${picked}/${lines.length}`} label="already in the basket" />
            <Stat value={String(aisles)} label={aisles === 1 ? "aisle to walk" : "aisles to walk"} />
          </section>

          {rest.length ? (
            <section className="board__section" aria-labelledby="also-heading">
              <div className="section-head">
                <div>
                  <p className="eyebrow">After that</p>
                  <h2 id="also-heading">Also lined up</h2>
                </div>
                <Link className="text-link" href="/discover">
                  Add another<span aria-hidden="true">→</span>
                </Link>
              </div>

              <div className="grid">
                {rest.map(({ recipe, batches }) => (
                  <div className="grid__item" key={recipe.id}>
                    <RecipeCard recipe={recipe} />
                    <div className="grid__item-tools">
                      <BatchStepper recipeId={recipe.id} batches={batches} />
                      <button type="button" className="text-link" onClick={() => cookNext(recipe.id)}>
                        Cook this next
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
                <p className="eyebrow">The pantry run</p>
                <h2 id="peek-heading">Still to buy</h2>
              </div>
              <Link className="text-link" href="/market">
                Open the market list<span aria-hidden="true">→</span>
              </Link>
            </div>

            {left.length ? (
              <ul className="peek-list">
                {left.slice(0, 8).map((line) => (
                  <li key={line.key}>
                    <i style={{ background: `hsl(${AISLE_HUE[line.aisle]})` }} aria-hidden="true" />
                    <span>{line.label}</span>
                    <b>{line.amount}</b>
                    <small>{line.aisle}</small>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="empty-note">Everything is ticked off. Time to cook.</p>
            )}
          </section>
        </>
      ) : (
        <section className="empty">
          <div className="empty__art" aria-hidden="true">
            <i />
            <i />
            <i />
          </div>
          <h2>Nothing on the menu</h2>
          <p>Search the shelf, paste a link from anywhere on the web, or let the pantry choose. The groceries sort themselves out.</p>
          <div className="empty__actions">
            <Link className="button button--solid" href="/discover">
              Browse everything
            </Link>
            <button type="button" className="button" onClick={() => addRecipe(randomRecipe())}>
              Pick one for me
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
