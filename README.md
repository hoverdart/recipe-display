# Saffron

A recipe pantry. Keep the recipes you actually cook, search a shelf full of them,
paste in links from anywhere on the web, and let the grocery list build itself.

Everything lives in the browser — no accounts, no server to run, no database.

```bash
npm install
npm run dev
```

Then open [http://localhost:3000](http://localhost:3000).

## What it does

- **This week** (`/`) — what you are cooking, with the next dish front and centre,
  its ingredients at a glance, and how far through the shopping you are.
- **Discover** (`/discover`) — search 45 built-in recipes by dish, cuisine, tag or
  ingredient (ranked, plural-folding, one typo forgiven), look further afield
  through TheMealDB, or paste a recipe URL and have it read for you.
- **Market list** (`/market`) — every ingredient the menu needs, with the same
  ingredient added together across recipes. Group it by aisle, by recipe, or A–Z;
  hide what you already have; switch to metric; copy the lot.
- **A page per recipe** (`/recipe/[id]`) — the full method plus the tools you
  want while cooking: a live clock, timers wired to the times mentioned in each
  step, batch scaling, unit switching, step ticking, keep-screen-on, print, and
  a notes field. Timers keep running while you wander to another page.

## How it fits together

```
app/
  page.tsx                 this week — the menu
  discover/                search, wider search, URL import
  market/                  the grocery list
  recipe/[id]/             one recipe (built-in recipes are prerendered)
  api/recipes/
    search/                dish or ingredient search via TheMealDB
    lookup/                one recipe by id, so shared links open
    extract/               reads JSON-LD Recipe data out of any recipe page
  components/              the screens and the shared pieces
  lib/
    library.ts             generated recipe data (do not hand-edit)
    measures.ts            parses "1 ½ tbsp", scales it, adds it up, writes it back
    aisles.ts              which part of the shop an ingredient comes from
    market.ts              merges a menu into one shopping list
    search.ts              ranked search over the shelf
    store.tsx             the pantry itself: menu, ticks, notes, timers
scripts/build-library.mjs  rebuilds the recipe data and photos
```

The importer only reads the [Recipe structured data](https://schema.org/Recipe) a
page already publishes, refuses private and internal addresses, and gives up on
anything oversized.

## Rebuilding the recipe library

Recipe text and photography come from [TheMealDB](https://www.themealdb.com).
Photos are downscaled into `public/food/` and a 16px version of each is inlined
as a blur placeholder.

```bash
node scripts/build-library.mjs   # needs macOS `sips` for the resizing
```

## Search engines

Every page is indexable, with a canonical URL, a unique description, Open Graph
and Twitter cards, and a `theme-color`. Recipe pages carry [Recipe structured
data](https://developers.google.com/search/docs/appearance/structured-data/recipe)
so they can appear as rich results, crediting the original site as the author.
`app/robots.ts` and `app/sitemap.ts` generate `/robots.txt` and `/sitemap.xml`
(the three sections plus a page per recipe).

Canonical links, social images and the sitemap are all built from
`NEXT_PUBLIC_SITE_URL`, and they are baked in at build time:

```bash
NEXT_PUBLIC_SITE_URL=https://your-domain.com npm run build
```

Without it they fall back to `http://localhost:3000`, which is fine locally and
wrong in production.

## Checks

```bash
npm run lint
npx tsc --noEmit
npm run build
```
