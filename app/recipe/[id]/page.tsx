import type { Metadata } from "next";

import { JsonLd } from "@/app/components/json-ld";
import { RecipeDetail } from "@/app/components/recipe-detail";
import { findLibraryRecipe, libraryRecipes } from "@/app/lib/recipes";
import { SITE_IMAGE, pageOpenGraph } from "@/app/lib/site";
import { breadcrumbJsonLd, recipeDescription, recipeJsonLd } from "@/app/lib/structured-data";

type Props = {
  params: Promise<{ id: string }>;
};

/** Shelf recipes get their own prerendered page; saved and web recipes resolve in the browser. */
export function generateStaticParams() {
  return libraryRecipes.map((recipe) => ({ id: recipe.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const recipe = findLibraryRecipe(id);

  // Recipes that only exist in one person's browser have nothing to index.
  if (!recipe) {
    return { title: "Recipe", robots: { index: false, follow: true } };
  }

  const description = recipeDescription(recipe);
  const url = `/recipe/${recipe.id}`;
  const image = recipe.image ?? SITE_IMAGE;

  return {
    title: recipe.title,
    description,
    alternates: { canonical: url },
    keywords: [recipe.title, recipe.cuisine, recipe.category, ...recipe.tags, "recipe", "ingredients", "method"].filter(
      (word): word is string => Boolean(word),
    ),
    openGraph: pageOpenGraph({
      type: "article",
      url,
      title: recipe.title,
      description,
      image,
      imageAlt: recipe.title,
    }),
    twitter: {
      card: "summary_large_image",
      title: recipe.title,
      description,
      images: [image],
    },
  };
}

export default async function RecipePage({ params }: Props) {
  const { id } = await params;
  const recipe = findLibraryRecipe(id);

  return (
    <>
      {recipe ? (
        <JsonLd
          data={[
            recipeJsonLd(recipe),
            breadcrumbJsonLd([
              { name: "Saffron", path: "/" },
              { name: "Discover", path: "/discover" },
              { name: recipe.title, path: `/recipe/${recipe.id}` },
            ]),
          ]}
        />
      ) : null}
      <RecipeDetail id={id} initialRecipe={recipe ?? null} />
    </>
  );
}
