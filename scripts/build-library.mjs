// Regenerates the built-in recipe library from TheMealDB.
//
//   node scripts/build-library.mjs
//
// Writes photographs to public/food/ and recipe data to app/lib/library.ts.
// Photos are downscaled with `sips` (macOS) and a 16px version of each is
// inlined as a blur placeholder so cards fade in instead of popping.

import { execFile } from "node:child_process";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";

const run = promisify(execFile);
const ROOT = path.resolve(import.meta.dirname, "..");
const PHOTO_DIR = path.join(ROOT, "public", "food");
const OUTPUT_FILE = path.join(ROOT, "app", "lib", "library.ts");
const PHOTO_WIDTH = 760;
const PHOTO_QUALITY = 45;

// Hand-picked so the shelf reads like a cookbook: a spread of courses,
// cuisines, weeknight dinners and weekend projects.
const MEAL_IDS = [
  52832, 52806, 52814, 52772, 53085, 52820, 53218, // chicken
  52770, 52834, 53053, 52904, 53238, // beef
  52959, 53191, 53151, 52773, 53144, // seafood
  52982, 52844, 52771, // pasta
  52908, 52963, 52865, 53266, 52785, 52867, // vegetarian
  52775, 53150, // vegan
  52854, 52855, 52965, // breakfast
  52893, 52858, 53116, 52860, 52859, // dessert
  52841, 52840, 52903, 53269, // soups & sides
  52949, 53034, // pork
  52843, 52808, // lamb
  52804, // misc
];

// The source mixes countries and demonyms, and a couple of tags are misspelled.
const CUISINE_NAMES = { France: "French", India: "Indian", Norway: "Norwegian", "United States": "American" };
const TAG_NAMES = { Desert: "Dessert", "Un Healthy": "Indulgent", Chilli: "Chilli heat" };
const MAX_STEP_LENGTH = 300;
const TARGET_STEP_LENGTH = 230;

function slugify(value) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function tidy(value) {
  return String(value ?? "")
    .replace(/\r/g, "")
    .replace(/[ \t]+/g, " ")
    .trim();
}

// Some sources hand over one enormous paragraph. Reflowing it into sentence
// groups keeps the cook-along step list readable without changing the words.
function reflow(step) {
  if (step.length <= MAX_STEP_LENGTH) return [step];

  const sentences = step.split(/(?<=[.!?])\s+(?=[A-Z(])/);
  const chunks = [];

  for (const sentence of sentences) {
    const current = chunks.at(-1);
    if (current && current.length + sentence.length <= TARGET_STEP_LENGTH) {
      chunks[chunks.length - 1] = `${current} ${sentence}`;
    } else {
      chunks.push(sentence);
    }
  }

  return chunks;
}

function toSteps(instructions) {
  return tidy(instructions.replace(/\r\n/g, "\n"))
    .split(/\n+|(?<=[.!?])\s+(?=STEP\s*\d)/gi)
    .map((step) =>
      step
        // Sources number their steps in half a dozen different ways.
        .replace(/^\s*(?:STEP\s*\d+[.:)]?|\d+[.):]|[-–•*])\s*/i, "")
        .trim(),
    )
    .filter((step) => step.length > 1)
    .flatMap(reflow);
}

function toIngredients(meal) {
  const ingredients = [];
  for (let index = 1; index <= 20; index += 1) {
    const name = tidy(meal[`strIngredient${index}`]);
    if (!name) continue;
    ingredients.push({ name, measure: tidy(meal[`strMeasure${index}`]) });
  }
  return ingredients;
}

function toTags(meal) {
  const tags = tidy(meal.strTags)
    .split(",")
    .map(tidy)
    .filter(Boolean)
    .map((tag) => tag.replace(/([a-z])([A-Z])/g, "$1 $2"))
    .map((tag) => TAG_NAMES[tag] ?? tag);
  return Array.from(new Set(tags));
}

async function fetchJson(url) {
  const response = await fetch(url, { headers: { Accept: "application/json" } });
  if (!response.ok) throw new Error(`${response.status} ${response.statusText} for ${url}`);
  return response.json();
}

async function buildPhoto(meal, slug, workDir) {
  const response = await fetch(meal.strMealThumb);
  if (!response.ok) throw new Error(`photo ${response.status} for ${meal.strMeal}`);

  const original = path.join(workDir, `${slug}-source.jpg`);
  const tiny = path.join(workDir, `${slug}-tiny.jpg`);
  const final = path.join(PHOTO_DIR, `${slug}.jpg`);

  await writeFile(original, Buffer.from(await response.arrayBuffer()));
  await run("sips", ["-s", "format", "jpeg", "-s", "formatOptions", String(PHOTO_QUALITY), "-Z", String(PHOTO_WIDTH), original, "--out", final]);
  await run("sips", ["-s", "format", "jpeg", "-s", "formatOptions", "45", "-Z", "16", original, "--out", tiny]);

  const blur = await readFile(tiny);
  return {
    image: `/food/${slug}.jpg`,
    blurDataURL: `data:image/jpeg;base64,${blur.toString("base64")}`,
  };
}

async function main() {
  await mkdir(PHOTO_DIR, { recursive: true });
  await mkdir(path.dirname(OUTPUT_FILE), { recursive: true });
  const workDir = await mkdtemp(path.join(tmpdir(), "saffron-photos-"));
  const recipes = [];

  try {
    for (const id of MEAL_IDS) {
      const { meals } = await fetchJson(`https://www.themealdb.com/api/json/v1/1/lookup.php?i=${id}`);
      const meal = meals?.[0];
      if (!meal) {
        console.warn(`skipped ${id}: no meal returned`);
        continue;
      }

      const title = tidy(meal.strMeal);
      const slug = slugify(title);
      const photo = await buildPhoto(meal, slug, workDir);

      recipes.push({
        id: `mdb-${meal.idMeal}`,
        slug,
        title,
        category: tidy(meal.strCategory),
        cuisine: CUISINE_NAMES[tidy(meal.strArea)] ?? tidy(meal.strArea),
        tags: toTags(meal),
        ...photo,
        ingredients: toIngredients(meal),
        steps: toSteps(meal.strInstructions),
        sourceName: tidy(meal.strSource) ? new URL(meal.strSource).hostname.replace(/^www\./, "") : "themealdb.com",
        sourceUrl: tidy(meal.strSource) || `https://www.themealdb.com/meal/${meal.idMeal}`,
        video: tidy(meal.strYoutube) || undefined,
      });

      console.log(`✓ ${title}`);
    }
  } finally {
    await rm(workDir, { recursive: true, force: true });
  }

  recipes.sort((a, b) => a.title.localeCompare(b.title));

  const file = `// Generated by scripts/build-library.mjs — do not edit by hand.
// Recipe text and photography: TheMealDB (https://www.themealdb.com).

import type { LibraryRecipe } from "./types";

export const library: LibraryRecipe[] = ${JSON.stringify(recipes, null, 2)};
`;

  await writeFile(OUTPUT_FILE, file);
  console.log(`\n${recipes.length} recipes → app/lib/library.ts`);
}

await main();
