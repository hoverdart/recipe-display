import type { Metadata } from "next";

import { RecipeDetail } from "@/app/components/recipe-detail";
import { findLibraryRecipe, libraryRecipes } from "@/app/lib/recipes";

type Props = {
  params: Promise<{ id: string }>;
};

/** Library recipes get their own prerendered page; saved and web recipes resolve in the browser. */
export function generateStaticParams() {
  return libraryRecipes.map((recipe) => ({ id: recipe.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const recipe = findLibraryRecipe(id);

  if (!recipe) return { title: "Recipe" };

  return {
    title: recipe.title,
    description: `${[recipe.cuisine, recipe.category].filter(Boolean).join(" · ")} — ${recipe.ingredients.length} ingredients, ${recipe.steps.length} steps.`,
  };
}

export default async function RecipePage({ params }: Props) {
  const { id } = await params;

  return <RecipeDetail id={id} initialRecipe={findLibraryRecipe(id) ?? null} />;
}
