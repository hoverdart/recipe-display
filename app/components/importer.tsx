"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { usePantry } from "@/app/lib/store";
import type { Recipe } from "@/app/lib/types";
import { FoodPhoto } from "./food-photo";

/**
 * Paste a recipe address and the server reads the recipe metadata the page
 * publishes, so nothing has to be typed in by hand.
 */
export function Importer() {
  const router = useRouter();
  const { addRecipe } = usePantry();
  const [url, setUrl] = useState("");
  const [found, setFound] = useState<Recipe | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const reset = () => {
    setUrl("");
    setFound(null);
    setError("");
  };

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (!url.trim()) {
      setError("Paste a recipe address first.");
      return;
    }

    setBusy(true);
    try {
      const response = await fetch("/api/recipes/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });
      const payload = (await response.json()) as { recipe?: Recipe; message?: string };
      if (!response.ok || !payload.recipe) {
        throw new Error(payload.message ?? "We could not read a recipe from that link.");
      }

      setFound(payload.recipe);
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "We could not read a recipe from that link.");
    } finally {
      setBusy(false);
    }
  }

  function save() {
    if (!found) return;
    addRecipe(found);
    reset();
    router.push(`/recipe/${found.id}`);
  }

  return (
    <section className="importer" id="import" aria-labelledby="import-heading">
      <div className="importer__intro">
        <span className="importer__mark" aria-hidden="true">
          ↗
        </span>
        <div>
          <p className="eyebrow">A RECIPE FROM ANYWHERE</p>
          <h2 id="import-heading">Found a keeper?</h2>
          <p>Paste the address and we will read its title, ingredients, method and photo into your pantry.</p>
        </div>
      </div>

      {found ? (
        <div className="review">
          <FoodPhoto
            src={found.image}
            alt={found.title}
            sizes="(max-width: 700px) 92vw, 220px"
            className="photo--review"
          />
          <div className="review__body">
            <p className="eyebrow">READY TO SAVE</p>
            <h3>{found.title}</h3>
            <p className="review__facts">
              {[found.sourceName, found.time, found.servings, `${found.ingredients.length} ingredients`, `${found.steps.length} steps`]
                .filter(Boolean)
                .join(" · ")}
            </p>
            <ul className="review__ingredients">
              {found.ingredients.slice(0, 8).map((ingredient, index) => (
                <li key={`${ingredient.name}-${index}`}>
                  <span>{ingredient.name}</span>
                  <b>{ingredient.measure}</b>
                </li>
              ))}
              {found.ingredients.length > 8 ? <li className="review__more">+{found.ingredients.length - 8} more</li> : null}
            </ul>
            <div className="review__actions">
              <button type="button" className="button button--solid" onClick={save}>
                Save to my kitchen<span aria-hidden="true"> →</span>
              </button>
              <button type="button" className="text-link" onClick={reset}>
                Try another link
              </button>
            </div>
          </div>
        </div>
      ) : (
        <form className="importer__form" onSubmit={onSubmit}>
          <label>
            <span className="sr-only">Recipe address</span>
            <input
              value={url}
              onChange={(event) => setUrl(event.target.value)}
              placeholder="https://a-recipe-you-love.com/…"
              inputMode="url"
              disabled={busy}
            />
          </label>
          <button type="submit" className="button button--solid" disabled={busy}>
            {busy ? "Reading the page…" : "Read the recipe"}
            <span aria-hidden="true">{busy ? " …" : " →"}</span>
          </button>
        </form>
      )}

      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}
    </section>
  );
}
