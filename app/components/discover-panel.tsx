"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { CATEGORIES, CUISINES, QUICK_SEARCHES, libraryRecipes, randomRecipe } from "@/app/lib/recipes";
import { EMPTY_FILTERS, hasFilters, searchRecipes, suggestTerms, type SearchFilters } from "@/app/lib/search";
import { usePantry } from "@/app/lib/store";
import type { Recipe } from "@/app/lib/types";
import { IconSearch } from "./icons";
import { Importer } from "./importer";
import { RecipeCard } from "./recipe-card";

const URL_SYNC_DELAY = 350;
const WEB_SEARCH_DELAY = 550;
const WEB_SEARCH_MIN_LENGTH = 3;

type WebState = "idle" | "loading" | "ready" | "error";

/** Search, filter, and import — everything that fills the shelf. */
export function DiscoverPanel() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { addRecipe } = usePantry();

  const [filters, setFilters] = useState<SearchFilters>(() => ({
    ...EMPTY_FILTERS,
    query: searchParams.get("q") ?? "",
  }));
  const [webRecipes, setWebRecipes] = useState<Recipe[]>([]);
  const [webState, setWebState] = useState<WebState>("idle");
  const [webMessage, setWebMessage] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const update = useCallback((patch: Partial<SearchFilters>) => setFilters((current) => ({ ...current, ...patch })), []);

  // ⌘K and the topbar link both arrive here asking for the cursor.
  useEffect(() => {
    if (searchParams.get("focus")) inputRef.current?.focus();
  }, [searchParams]);

  // Keep the address bar in step so a search can be shared or reloaded.
  useEffect(() => {
    const timeout = setTimeout(() => {
      const query = filters.query.trim();
      const next = query ? `/discover?q=${encodeURIComponent(query)}` : "/discover";
      if (next !== `${window.location.pathname}${window.location.search}`) {
        router.replace(next, { scroll: false });
      }
    }, URL_SYNC_DELAY);

    return () => clearTimeout(timeout);
  }, [filters.query, router]);

  const hits = useMemo(() => searchRecipes(libraryRecipes, filters), [filters]);

  const query = filters.query.trim();

  // The wider search runs a beat after you stop typing, and only when the
  // shelf itself is thin on answers.
  useEffect(() => {
    if (query.length < WEB_SEARCH_MIN_LENGTH) {
      setWebRecipes([]);
      setWebState("idle");
      return;
    }

    const controller = new AbortController();
    const timeout = setTimeout(async () => {
      setWebState("loading");
      setWebMessage("");
      try {
        const response = await fetch(`/api/recipes/search?q=${encodeURIComponent(query)}`, {
          signal: controller.signal,
        });
        const payload = (await response.json()) as { recipes?: Recipe[]; message?: string };
        if (!response.ok) throw new Error(payload.message ?? "The wider search is not answering.");

        setWebRecipes(payload.recipes ?? []);
        setWebState("ready");
      } catch (problem) {
        if (controller.signal.aborted) return;
        setWebRecipes([]);
        setWebState("error");
        setWebMessage(problem instanceof Error ? problem.message : "The wider search is not answering.");
      }
    }, WEB_SEARCH_DELAY);

    return () => {
      controller.abort();
      clearTimeout(timeout);
    };
  }, [query]);

  const shelfIds = useMemo(() => new Set(hits.map((hit) => hit.recipe.id)), [hits]);
  const extraWeb = webRecipes.filter((recipe) => !shelfIds.has(recipe.id));
  const suggestions = query && !hits.length ? suggestTerms(libraryRecipes, query) : [];

  return (
    <div className="board">
      <header className="board__head">
        <div>
          <p className="eyebrow">THE SHELF</p>
          <h1>
            Find something <em>lovely</em> to cook
          </h1>
          <p className="board__lede">
            {libraryRecipes.length} recipes in the pantry, searchable by dish, cuisine, tag or any ingredient you have
            in the fridge.
          </p>
        </div>
        <button type="button" className="button" onClick={() => addRecipe(randomRecipe())}>
          Surprise me
        </button>
      </header>

      <section className="search" aria-label="Search recipes">
        <div className="search__field">
          <IconSearch className="search__icon" />
          <input
            ref={inputRef}
            value={filters.query}
            onChange={(event) => update({ query: event.target.value })}
            placeholder="Search by dish or ingredient — try “prawns” or “one pan”"
            aria-label="Search recipes"
            enterKeyHint="search"
          />
          {filters.query ? (
            <button type="button" className="search__clear" onClick={() => update({ query: "" })}>
              Clear
            </button>
          ) : (
            <kbd>⌘K</kbd>
          )}
        </div>

        <div className="search__quick">
          <span>Try:</span>
          {QUICK_SEARCHES.map((term) => (
            <button key={term} type="button" onClick={() => update({ query: term })}>
              {term}
            </button>
          ))}
        </div>

        <div className="filters">
          <div className="filters__chips" role="group" aria-label="Filter by course">
            <button
              type="button"
              className={filters.category === null ? "chip chip--on" : "chip"}
              onClick={() => update({ category: null })}
            >
              Everything
            </button>
            {CATEGORIES.map((category) => (
              <button
                key={category}
                type="button"
                className={filters.category === category ? "chip chip--on" : "chip"}
                onClick={() => update({ category: filters.category === category ? null : category })}
              >
                {category}
              </button>
            ))}
          </div>

          <div className="filters__selects">
            <label>
              <span>Cuisine</span>
              <select
                value={filters.cuisine ?? ""}
                onChange={(event) => update({ cuisine: event.target.value || null })}
              >
                <option value="">Anywhere</option>
                {CUISINES.map((cuisine) => (
                  <option key={cuisine} value={cuisine}>
                    {cuisine}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span>Order</span>
              <select value={filters.sort} onChange={(event) => update({ sort: event.target.value as SearchFilters["sort"] })}>
                <option value="relevance">Best match</option>
                <option value="az">A to Z</option>
              </select>
            </label>
            {hasFilters(filters) ? (
              <button type="button" className="text-link" onClick={() => setFilters(EMPTY_FILTERS)}>
                Reset
              </button>
            ) : null}
          </div>
        </div>

        <p className="search__count" aria-live="polite">
          {hits.length ? `${hits.length} ${hits.length === 1 ? "recipe" : "recipes"} on the shelf` : "Nothing on the shelf matches"}
          {query ? ` for “${query}”` : ""}
        </p>
      </section>

      {hits.length ? (
        <div className="grid">
          {hits.map((hit, index) => (
            <RecipeCard key={hit.recipe.id} recipe={hit.recipe} reasons={hit.reasons} eager={index < 3} />
          ))}
        </div>
      ) : (
        <section className="empty empty--inline">
          <h2>No matches on the shelf</h2>
          {suggestions.length ? (
            <p>
              Did you mean{" "}
              {suggestions.map((term, index) => (
                <span key={term}>
                  {index > 0 ? ", " : ""}
                  <button type="button" className="text-link" onClick={() => update({ query: term })}>
                    {term}
                  </button>
                </span>
              ))}
              ?
            </p>
          ) : (
            <p>Try a single ingredient, or search the wider web below.</p>
          )}
        </section>
      )}

      {query.length >= WEB_SEARCH_MIN_LENGTH ? (
        <section className="board__section" aria-labelledby="web-heading">
          <div className="section-head">
            <div>
              <p className="eyebrow">BEYOND THE SHELF</p>
              <h2 id="web-heading">Found online for “{query}”</h2>
            </div>
            {webState === "loading" ? <span className="section-head__note">searching…</span> : null}
          </div>

          {webState === "error" ? <p className="form-error">{webMessage}</p> : null}

          {webState === "ready" && !extraWeb.length ? (
            <p className="empty-note">Nothing new out there — the shelf already has the best of it.</p>
          ) : null}

          {extraWeb.length ? (
            <div className="grid">
              {extraWeb.map((recipe) => (
                <RecipeCard key={recipe.id} recipe={recipe} />
              ))}
            </div>
          ) : null}

          {webState === "loading" ? (
            <div className="grid" aria-hidden="true">
              {[0, 1, 2].map((index) => (
                <div className="card card--ghost" key={index} />
              ))}
            </div>
          ) : null}
        </section>
      ) : null}

      <Importer />
    </div>
  );
}
