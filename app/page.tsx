"use client";

import { FormEvent, KeyboardEvent, useEffect, useMemo, useState } from "react";

type Ingredient = {
  id: string;
  name: string;
  amount: string;
  category: "Produce" | "Meat & seafood" | "Dairy & eggs" | "Pantry" | "Bakery";
};

type Recipe = {
  id: string;
  title: string;
  source: string;
  time: string;
  servings: string;
  label: string;
  description: string;
  art: "tomato" | "green" | "gold" | "berry";
  ingredients: Ingredient[];
};

const STORAGE_KEY = "saffron-pantry-v1";

const recipes: Recipe[] = [
  {
    id: "tomato-risotto",
    title: "Blistered tomato risotto",
    source: "The kitchen table",
    time: "45 min",
    servings: "4 servings",
    label: "Italian-ish",
    description: "A slow, glossy supper with basil folded in at the end.",
    art: "tomato",
    ingredients: [
      { id: "arborio", name: "Arborio rice", amount: "1½ cups", category: "Pantry" },
      { id: "tomatoes", name: "Cherry tomatoes", amount: "1½ lbs", category: "Produce" },
      { id: "basil", name: "Fresh basil", amount: "1 bunch", category: "Produce" },
      { id: "parmesan", name: "Parmesan", amount: "4 oz", category: "Dairy & eggs" },
    ],
  },
  {
    id: "lemon-chicken",
    title: "Jammy lemon chicken",
    source: "Saffron test kitchen",
    time: "35 min",
    servings: "4 servings",
    label: "Weeknight",
    description: "A one-pan chicken dinner with warm shallots and bright lemon.",
    art: "gold",
    ingredients: [
      { id: "chicken", name: "Chicken thighs", amount: "2 lbs", category: "Meat & seafood" },
      { id: "lemons", name: "Lemons", amount: "2", category: "Produce" },
      { id: "shallots", name: "Shallots", amount: "3", category: "Produce" },
      { id: "broth", name: "Chicken broth", amount: "1 cup", category: "Pantry" },
    ],
  },
  {
    id: "herby-beans",
    title: "Herby white beans",
    source: "Sunday pantry",
    time: "20 min",
    servings: "2 servings",
    label: "Pantry hero",
    description: "Creamy beans, crisp greens, and toast for a gentle dinner.",
    art: "green",
    ingredients: [
      { id: "beans", name: "Cannellini beans", amount: "2 cans", category: "Pantry" },
      { id: "kale", name: "Tuscan kale", amount: "1 bunch", category: "Produce" },
      { id: "garlic", name: "Garlic", amount: "4 cloves", category: "Produce" },
      { id: "bread", name: "Sourdough", amount: "1 loaf", category: "Bakery" },
    ],
  },
  {
    id: "berry-oats",
    title: "Roasted berry oats",
    source: "Morning ritual",
    time: "30 min",
    servings: "4 servings",
    label: "Breakfast",
    description: "Bubbly berries and toasted oats for a weekday-ready breakfast.",
    art: "berry",
    ingredients: [
      { id: "berries", name: "Mixed berries", amount: "12 oz", category: "Produce" },
      { id: "oats", name: "Rolled oats", amount: "2 cups", category: "Pantry" },
      { id: "yogurt", name: "Greek yogurt", amount: "1 cup", category: "Dairy & eggs" },
    ],
  },
];

const starterPlan = [recipes[0]];

function makeImportedRecipe(url: string, ingredientText: string): Recipe | null {
  const trimmedUrl = url.trim();
  if (!trimmedUrl) return null;

  let source = "A saved recipe";
  let title = "Recipe from the web";
  try {
    const normalizedUrl = trimmedUrl.startsWith("http") ? trimmedUrl : `https://${trimmedUrl}`;
    const parsedUrl = new URL(normalizedUrl);
    source = parsedUrl.hostname.replace(/^www\./, "");
    title = `Recipe from ${source}`;
  } catch {
    return null;
  }

  const ingredients = ingredientText
    .split(/[\n,]/)
    .map((entry, index): Ingredient | null => {
      const cleanEntry = entry.trim();
      if (!cleanEntry) return null;
      const match = cleanEntry.match(/^([\d¼½¾⅓⅔]+(?:\s*[\w]+)?)\s+(.+)$/i);
      return {
        id: `imported-${Date.now()}-${index}`,
        name: match?.[2] ?? cleanEntry,
        amount: match?.[1] ?? "as needed",
        category: "Pantry",
      };
    })
    .filter((ingredient): ingredient is Ingredient => ingredient !== null);

  return {
    id: `recipe-${Date.now()}`,
    title,
    source,
    time: "Time unknown",
    servings: "Saved from web",
    label: "Your find",
    description: ingredients.length ? "Ingredients added to your market list." : "Add ingredient amounts whenever you are ready.",
    art: "berry",
    ingredients,
  };
}

function preventFormEnter(event: KeyboardEvent<HTMLInputElement>) {
  if (event.key === "Enter") event.preventDefault();
}

function PantryMark() {
  return (
    <div className="pantry-mark" aria-hidden="true">
      <span />
      <span />
      <span />
    </div>
  );
}

function FoodArt({ variant }: { variant: Recipe["art"] }) {
  return (
    <div className={`food-art food-art--${variant}`} aria-hidden="true">
      <i className="plate" />
      <i className="food food-one" />
      <i className="food food-two" />
      <i className="food food-three" />
      <i className="leaf leaf-one" />
      <i className="leaf leaf-two" />
    </div>
  );
}

export default function Home() {
  const [plannedRecipes, setPlannedRecipes] = useState<Recipe[]>(starterPlan);
  const [checkedItems, setCheckedItems] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [showImporter, setShowImporter] = useState(false);
  const [website, setWebsite] = useState("");
  const [ingredientText, setIngredientText] = useState("");
  const [notice, setNotice] = useState("");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const data = JSON.parse(saved) as { plannedRecipes?: Recipe[]; checkedItems?: string[] };
        if (data.plannedRecipes?.length) setPlannedRecipes(data.plannedRecipes);
        if (data.checkedItems) setCheckedItems(data.checkedItems);
      }
    } catch {
      // The starter plan remains available if saved data is unavailable or malformed.
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ plannedRecipes, checkedItems }));
    } catch {
      // The UI stays useful if storage is disabled by the browser.
    }
  }, [checkedItems, plannedRecipes, ready]);

  const filteredRecipes = useMemo(() => {
    const normalizedQuery = query.toLowerCase().trim();
    if (!normalizedQuery) return recipes;
    return recipes.filter((recipe) =>
      [recipe.title, recipe.label, recipe.description, ...recipe.ingredients.map((ingredient) => ingredient.name)]
        .join(" ")
        .toLowerCase()
        .includes(normalizedQuery),
    );
  }, [query]);

  const groceryItems = useMemo(() => {
    const groceryMap = new Map<string, Ingredient & { sources: number }>();
    plannedRecipes.forEach((recipe) => {
      recipe.ingredients.forEach((ingredient) => {
        const key = ingredient.name.toLowerCase();
        const existing = groceryMap.get(key);
        groceryMap.set(key, existing ? { ...existing, sources: existing.sources + 1 } : { ...ingredient, sources: 1 });
      });
    });
    return Array.from(groceryMap.values());
  }, [plannedRecipes]);

  const groupedGroceries = useMemo(() => {
    return groceryItems.reduce<Record<string, (Ingredient & { sources: number })[]>>((groups, ingredient) => {
      groups[ingredient.category] ??= [];
      groups[ingredient.category].push(ingredient);
      return groups;
    }, {});
  }, [groceryItems]);

  const saveRecipe = (recipe: Recipe) => {
    setPlannedRecipes((current) => {
      if (current.some((item) => item.id === recipe.id)) return current;
      return [...current, recipe];
    });
    setNotice(`${recipe.title} is on this week's plan.`);
  };

  const removeRecipe = (recipeId: string) => {
    setPlannedRecipes((current) => current.filter((recipe) => recipe.id !== recipeId));
    setNotice("Recipe removed from your plan.");
  };

  const toggleGrocery = (ingredient: Ingredient) => {
    setCheckedItems((current) =>
      current.includes(ingredient.name) ? current.filter((name) => name !== ingredient.name) : [...current, ingredient.name],
    );
  };

  const handleImport = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const importedRecipe = makeImportedRecipe(website, ingredientText);
    if (!importedRecipe) {
      setNotice("Enter a valid recipe website to save it.");
      return;
    }
    saveRecipe(importedRecipe);
    setWebsite("");
    setIngredientText("");
    setShowImporter(false);
  };

  const checkedCount = groceryItems.filter((item) => checkedItems.includes(item.name)).length;

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#top" aria-label="Saffron home">
          <PantryMark />
          <span>saffron<span className="brand-dot">.</span></span>
        </a>

        <nav className="main-nav" aria-label="Main navigation">
          <a className="nav-link nav-link--active" href="#discover"><span className="nav-icon">⌂</span> Discover</a>
          <a className="nav-link" href="#this-week"><span className="nav-icon">▣</span> This week <b>{plannedRecipes.length}</b></a>
          <a className="nav-link" href="#market-list"><span className="nav-icon">▤</span> Market list <b>{groceryItems.length}</b></a>
        </nav>

        <div className="sidebar-bottom">
          <div className="season-card">
            <span className="season-card__eyebrow">IN SEASON</span>
            <strong>Late summer tomatoes</strong>
            <span>Sweet, jammy, and everywhere.</span>
            <i className="tiny-tomato" aria-hidden="true" />
          </div>
          <button className="profile-button" type="button">
            <span className="avatar">M</span>
            <span><strong>Marin</strong><small>Home cook</small></span>
            <span aria-hidden="true">•••</span>
          </button>
        </div>
      </aside>

      <section className="content" id="top">
        <header className="topbar">
          <p><span className="sparkle">✦</span> Tuesday, August 18</p>
          <div className="topbar-actions">
            <button className="round-button" type="button" aria-label="Notifications">♢</button>
            <button className="round-button" type="button" aria-label="Settings">⌘</button>
          </div>
        </header>

        <section className="hero" id="discover">
          <div className="hero-copy">
            <p className="eyebrow">YOUR KITCHEN, IN ORDER</p>
            <h1>Supper, <em>sorted.</em></h1>
            <p className="hero-text">Find something lovely to cook, keep the recipe, and let the shopping list take care of itself.</p>
            <label className="search-field">
              <span aria-hidden="true">⌕</span>
              <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search by dish or ingredient" />
              <kbd>⌘ K</kbd>
            </label>
            <div className="quick-picks">
              <span>Try:</span>
              {["chicken", "tomatoes", "one pan"].map((term) => (
                <button key={term} type="button" onClick={() => setQuery(term)}>{term}</button>
              ))}
            </div>
          </div>
          <div className="hero-art" aria-hidden="true">
            <div className="hero-sun" />
            <div className="hero-plate"><div className="hero-tomato tomato-a" /><div className="hero-tomato tomato-b" /><div className="hero-tomato tomato-c" /><div className="hero-herb herb-a" /><div className="hero-herb herb-b" /></div>
            <span className="art-note">good things<br />take thyme</span>
          </div>
        </section>

        <section className="recipe-section" aria-labelledby="for-you-heading">
          <div className="section-heading">
            <div><p className="eyebrow">A LITTLE INSPIRATION</p><h2 id="for-you-heading">Recipes for you</h2></div>
            <button className="text-button" type="button" onClick={() => setQuery("")}>See all <span>→</span></button>
          </div>
          <div className="recipe-grid">
            {filteredRecipes.map((recipe) => {
              const isSaved = plannedRecipes.some((item) => item.id === recipe.id);
              return (
                <article className="recipe-card" key={recipe.id}>
                  <FoodArt variant={recipe.art} />
                  <div className="recipe-card__body">
                    <div className="card-topline"><span>{recipe.label}</span><button type="button" aria-label={`Save ${recipe.title}`} onClick={() => saveRecipe(recipe)} className={isSaved ? "bookmark bookmark--saved" : "bookmark"}>♧</button></div>
                    <h3>{recipe.title}</h3>
                    <p>{recipe.description}</p>
                    <div className="recipe-meta"><span>◷ {recipe.time}</span><span>♢ {recipe.servings}</span></div>
                  </div>
                  <button className={isSaved ? "add-button add-button--saved" : "add-button"} type="button" onClick={() => saveRecipe(recipe)}>{isSaved ? "In your plan" : "Add to plan"} <span>{isSaved ? "✓" : "+"}</span></button>
                </article>
              );
            })}
          </div>
          {filteredRecipes.length === 0 && <p className="no-results">No recipes in the cupboard for “{query}” just yet. Try tomatoes, chicken, or a different ingredient.</p>}
        </section>

        <section className="import-section" id="import-recipe">
          <div className="import-copy">
            <span className="source-mark" aria-hidden="true">↗</span>
            <div><p className="eyebrow">RECIPE FROM ANYWHERE</p><h2>Found a keeper?</h2><p>Paste a recipe website and add its ingredients. It stays in your kitchen, and on your list.</p></div>
          </div>
          <button className="import-toggle" type="button" onClick={() => setShowImporter((isOpen) => !isOpen)} aria-expanded={showImporter}>{showImporter ? "Close" : "Save a website"} <span>→</span></button>
          {showImporter && (
            <form className="import-form" onSubmit={handleImport}>
              <label>Recipe link<input value={website} onChange={(event) => setWebsite(event.target.value)} onKeyDown={preventFormEnter} placeholder="https://your-favorite-recipe.com/..." inputMode="url" /></label>
              <label>Ingredients <small>one per line, with amounts if you have them</small><textarea value={ingredientText} onChange={(event) => setIngredientText(event.target.value)} placeholder={"2 lbs chicken thighs\n3 tomatoes\n1 bunch basil"} rows={4} /></label>
              <button type="submit" className="save-recipe-button">Save to my kitchen <span>→</span></button>
            </form>
          )}
        </section>

        <section className="week-section" id="this-week" aria-labelledby="this-week-heading">
          <div className="section-heading"><div><p className="eyebrow">YOUR COOKING SHELF</p><h2 id="this-week-heading">On the menu</h2></div><span className="week-count">{plannedRecipes.length} recipe{plannedRecipes.length === 1 ? "" : "s"} saved</span></div>
          <div className="saved-recipes">
            {plannedRecipes.map((recipe) => <article className="saved-recipe" key={recipe.id}><FoodArt variant={recipe.art} /><div><span>{recipe.source}</span><h3>{recipe.title}</h3><p>{recipe.time} · {recipe.servings}</p></div><button type="button" onClick={() => removeRecipe(recipe.id)} aria-label={`Remove ${recipe.title}`}>×</button></article>)}
          </div>
        </section>
      </section>

      <aside className="market-panel" id="market-list">
        <div className="market-heading"><div><p className="eyebrow">THE PANTRY RUN</p><h2>Market list</h2></div><button type="button" className="dots-button" aria-label="Market list options">•••</button></div>
        <div className="market-progress"><span>{checkedCount} of {groceryItems.length} picked up</span><div><i style={{ width: groceryItems.length ? `${(checkedCount / groceryItems.length) * 100}%` : "0%" }} /></div></div>
        <div className="market-list">
          {Object.entries(groupedGroceries).map(([category, ingredients]) => (
            <section className="market-group" key={category}><h3>{category}</h3>{ingredients.map((ingredient) => {
              const isChecked = checkedItems.includes(ingredient.name);
              return <label className={isChecked ? "grocery grocery--checked" : "grocery"} key={ingredient.name}><input type="checkbox" checked={isChecked} onChange={() => toggleGrocery(ingredient)} /><span className="checkmark">✓</span><span className="grocery-name">{ingredient.name}{ingredient.sources > 1 && <small> · {ingredient.sources} recipes</small>}</span><strong>{ingredient.amount}</strong></label>;
            })}</section>
          ))}
        </div>
        <div className="market-footer"><span className="basket" aria-hidden="true">⌑</span><p><strong>Everything in one place.</strong><br />Your recipes quietly make the list.</p></div>
      </aside>
      <p className={notice ? "notice notice--visible" : "notice"} role="status">{notice}</p>
    </main>
  );
}
