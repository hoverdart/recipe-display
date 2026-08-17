"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";

import { AISLE_HUE, aisleFor } from "@/app/lib/aisles";
import { extractDurations, formatMeasure, normalizeName, parseMeasure } from "@/app/lib/measures";
import { usePantry } from "@/app/lib/store";
import type { Recipe } from "@/app/lib/types";
import { FoodPhoto } from "./food-photo";
import { KitchenClock, TimerList, TimerStarter } from "./kitchen-timers";

const SCALES = [
  { value: 0.5, label: "½" },
  { value: 1, label: "1" },
  { value: 2, label: "2" },
  { value: 3, label: "3" },
];

const ORIGIN_LABEL: Record<Recipe["origin"], string> = {
  library: "From the shelf",
  web: "Found online",
  import: "My import",
};

type WakeLockNavigator = Navigator & {
  wakeLock?: { request: (type: "screen") => Promise<{ release: () => Promise<void> }> };
};

/** Browsers differ, and only the browser knows — so this is read after mount. */
const NO_CHANGES = () => () => {};

/** Keeps the screen awake while your hands are covered in flour. */
function useWakeLock() {
  const sentinel = useRef<{ release: () => Promise<void> } | null>(null);
  const [held, setHeld] = useState(false);
  const supported = useSyncExternalStore(
    NO_CHANGES,
    () => "wakeLock" in navigator,
    () => false,
  );

  useEffect(() => {
    return () => {
      void sentinel.current?.release();
      sentinel.current = null;
    };
  }, []);

  async function toggle() {
    const lock = (navigator as WakeLockNavigator).wakeLock;
    if (!lock) return;

    if (sentinel.current) {
      await sentinel.current.release();
      sentinel.current = null;
      setHeld(false);
      return;
    }

    try {
      sentinel.current = await lock.request("screen");
      setHeld(true);
    } catch {
      setHeld(false);
    }
  }

  return { supported, held, toggle };
}

/** Every time a step mentions, say, 20 minutes, that becomes a one-tap timer. */
function StepTimers({ step, recipe }: { step: string; recipe: Recipe }) {
  const { startTimer } = usePantry();
  const durations = useMemo(() => extractDurations(step), [step]);
  if (!durations.length) return null;

  return (
    <span className="step__timers">
      {durations.map((duration) => (
        <button
          key={duration.ms}
          type="button"
          className="pill-button pill-button--tiny"
          title={`Start a ${duration.label} timer`}
          onClick={() =>
            startTimer({
              label: duration.label,
              durationMs: duration.ms,
              recipeId: recipe.id,
              recipeTitle: recipe.title,
            })
          }
        >
          <span aria-hidden="true">◔</span> {duration.label}
        </button>
      ))}
    </span>
  );
}

type Props = {
  id: string;
  /** Filled in on the server for shelf recipes so the page renders instantly. */
  initialRecipe: Recipe | null;
};

/**
 * One recipe, everything about it, plus the tools you actually want while
 * cooking: a clock, timers wired into the method, batch scaling, unit
 * switching, step ticking, and somewhere to write what you changed.
 */
export function RecipeDetail({ id, initialRecipe }: Props) {
  const {
    hydrated,
    state,
    getRecipe,
    isPlanned,
    addRecipe,
    removeRecipe,
    setBatches,
    toggleStep,
    resetSteps,
    setNote,
    togglePicked,
  } = usePantry();

  const [fetched, setFetched] = useState<Recipe | null>(null);
  const [lookupFailed, setLookupFailed] = useState(false);
  const [chosenScale, setChosenScale] = useState<number | null>(null);
  const [metric, setMetric] = useState(false);
  const requested = useRef(false);
  const wakeLock = useWakeLock();

  const stored = hydrated ? getRecipe(id) : undefined;
  const recipe = initialRecipe ?? stored ?? fetched;
  const planned = isPlanned(id);
  const batches = state.plan.find((entry) => entry.recipeId === id)?.batches ?? 1;
  // Cooking a double batch? Start from the amount you planned.
  const scale = chosenScale ?? (planned ? batches : 1);
  const canLookUp = /^mdb-\d+$/.test(id);

  // A link to a recipe found online still opens, even on a fresh device.
  useEffect(() => {
    if (!hydrated || requested.current || initialRecipe || stored || !canLookUp) return;

    requested.current = true;
    let active = true;

    fetch(`/api/recipes/lookup?id=${encodeURIComponent(id)}`)
      .then(async (response) => {
        const payload = (await response.json()) as { recipe?: Recipe };
        if (!active) return;
        if (payload.recipe) setFetched(payload.recipe);
        else setLookupFailed(true);
      })
      .catch(() => {
        if (active) setLookupFailed(true);
      });

    return () => {
      active = false;
    };
  }, [canLookUp, hydrated, id, initialRecipe, stored]);

  if (!recipe) {
    const looking = !hydrated || (canLookUp && !lookupFailed);

    return (
      <div className="board">
        <section className="empty">
          <div className="empty__art" aria-hidden="true">
            <i />
            <i />
            <i />
          </div>
          <h1>{looking ? "Finding that recipe…" : "That recipe isn't here"}</h1>
          {looking ? null : <p>It may have been taken out of the pantry, or the link points at something we cannot read.</p>}
          <div className="empty__actions">
            <Link className="button button--solid" href="/discover">
              Search the shelf
            </Link>
            <Link className="text-link" href="/">
              Back to this week
            </Link>
          </div>
        </section>
      </div>
    );
  }

  const stepsDone = state.progress[recipe.id] ?? [];
  const notes = state.notes[recipe.id] ?? "";
  const facts = [recipe.cuisine, recipe.category, recipe.time, recipe.servings].filter(Boolean);

  return (
    <article className="recipe">
      <nav className="recipe__back" aria-label="Breadcrumb">
        <Link className="text-link" href={planned ? "/" : "/discover"}>
          <span aria-hidden="true">← </span>
          {planned ? "Back to this week" : "Back to the shelf"}
        </Link>
      </nav>

      <header className="recipe__hero">
        <div className="hero__panel">
          <p className="eyebrow eyebrow--light">{ORIGIN_LABEL[recipe.origin]}</p>
          <h1>{recipe.title}</h1>
          <p className="recipe__facts">
            {[...facts, `${recipe.ingredients.length} ingredients`, `${recipe.steps.length} steps`].join(" · ")}
          </p>

          <div className="recipe__actions">
            <button
              type="button"
              className={planned ? "button button--ghost" : "button button--saffron"}
              onClick={() => (planned ? removeRecipe(recipe.id) : addRecipe(recipe))}
            >
              {planned ? "On the menu — take it off" : "Add to the menu"}
              <span aria-hidden="true">{planned ? "✓" : "+"}</span>
            </button>

            {planned ? (
              <div className="stepper stepper--light" role="group" aria-label="Batches on the menu">
                <button
                  type="button"
                  onClick={() => setBatches(recipe.id, batches - 1)}
                  disabled={batches <= 1}
                  aria-label="Fewer batches"
                >
                  −
                </button>
                <span>
                  {batches} <small>{batches === 1 ? "batch" : "batches"}</small>
                </span>
                <button type="button" onClick={() => setBatches(recipe.id, batches + 1)} aria-label="More batches">
                  +
                </button>
              </div>
            ) : null}

            {recipe.sourceUrl ? (
              <a className="text-link text-link--light" href={recipe.sourceUrl} target="_blank" rel="noreferrer">
                {recipe.sourceName ?? "The original"}
                <span aria-hidden="true"> ↗</span>
              </a>
            ) : null}
            {recipe.video ? (
              <a className="text-link text-link--light" href={recipe.video} target="_blank" rel="noreferrer">
                Watch it made<span aria-hidden="true"> ↗</span>
              </a>
            ) : null}
          </div>
        </div>

        <div className="hero__media">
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
      </header>

      {recipe.tags.length ? (
        <ul className="tag-row">
          {recipe.tags.map((tag) => (
            <li key={tag}>{tag}</li>
          ))}
        </ul>
      ) : null}

      <section className="cookbar" aria-label="Cooking tools">
        <KitchenClock />

        <div className="tool">
          <span className="tool__label">Batch</span>
          <div className="tool__row">
            <div className="segmented segmented--small" role="group" aria-label="Scale the ingredients">
              {SCALES.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  className={scale === option.value ? "segmented__button segmented__button--on" : "segmented__button"}
                  onClick={() => setChosenScale(option.value)}
                  aria-pressed={scale === option.value}
                >
                  ×{option.label}
                </button>
              ))}
            </div>
            <label className="switch">
              <input type="checkbox" checked={metric} onChange={(event) => setMetric(event.target.checked)} />
              <span>Metric</span>
            </label>
          </div>
        </div>

        <TimerStarter recipe={recipe} />

        <div className="tool">
          <span className="tool__label">Kitchen</span>
          <div className="tool__row">
            {wakeLock.supported ? (
              <button
                type="button"
                className={wakeLock.held ? "pill-button pill-button--solid" : "pill-button"}
                onClick={() => void wakeLock.toggle()}
              >
                {wakeLock.held ? "Screen staying on" : "Keep screen on"}
              </button>
            ) : null}
            <button type="button" className="pill-button" onClick={() => window.print()}>
              Print
            </button>
            {stepsDone.length ? (
              <button type="button" className="pill-button" onClick={() => resetSteps(recipe.id)}>
                Clear ticks
              </button>
            ) : null}
          </div>
        </div>
      </section>

      <TimerList />

      <div className="recipe__columns">
        <section className="ingredients" aria-labelledby="ingredients-heading">
          <div className="section-head">
            <div>
              <p className="eyebrow">What you need</p>
              <h2 id="ingredients-heading">Ingredients</h2>
            </div>
            {scale !== 1 ? <span className="section-head__note">amounts ×{scale}</span> : null}
          </div>

          <ul className="ingredient-list">
            {recipe.ingredients.map((ingredient, index) => {
              const key = normalizeName(ingredient.name);
              const aisle = aisleFor(ingredient.name);
              const have = state.picked.includes(key);

              return (
                <li key={`${key}-${index}`} className={have ? "ingredient ingredient--have" : "ingredient"}>
                  <i style={{ background: `hsl(${AISLE_HUE[aisle]})` }} title={aisle} aria-hidden="true" />
                  <span className="ingredient__name">{ingredient.name}</span>
                  <b className="ingredient__amount">{formatMeasure(parseMeasure(ingredient.measure), scale, metric)}</b>
                  <button
                    type="button"
                    className="ingredient__tick"
                    onClick={() => togglePicked(key)}
                    aria-pressed={have}
                    title={have ? "Already in the basket" : "Mark as bought"}
                  >
                    {have ? "got it" : "tick"}
                  </button>
                </li>
              );
            })}
          </ul>

          <p className="ingredients__note">
            Tick something here and it comes off the{" "}
            <Link className="text-link" href="/market">
              market list
            </Link>{" "}
            too.
          </p>
        </section>

        <section className="method" aria-labelledby="method-heading">
          <div className="section-head">
            <div>
              <p className="eyebrow">How it goes</p>
              <h2 id="method-heading">Method</h2>
            </div>
            <span className="section-head__note">
              {stepsDone.length} of {recipe.steps.length} done
            </span>
          </div>

          <ol className="steps">
            {recipe.steps.map((step, index) => {
              const done = stepsDone.includes(index);
              return (
                <li key={index} className={done ? "step step--done" : "step"}>
                  <label>
                    <input type="checkbox" checked={done} onChange={() => toggleStep(recipe.id, index)} />
                    <span className="step__number" aria-hidden="true">
                      {index + 1}
                    </span>
                    <span className="step__text">{step}</span>
                  </label>
                  <StepTimers step={step} recipe={recipe} />
                </li>
              );
            })}
          </ol>

          <div className="notes">
            <label htmlFor="recipe-notes" className="eyebrow">
              My notes
            </label>
            <textarea
              id="recipe-notes"
              value={notes}
              placeholder="Doubled the garlic. Needed five more minutes."
              onChange={(event) => setNote(recipe.id, event.target.value)}
            />
          </div>
        </section>
      </div>
    </article>
  );
}
