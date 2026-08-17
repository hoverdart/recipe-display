import type { Metadata } from "next";

import { DiscoverPanel } from "../components/discover-panel";
import { JsonLd } from "../components/json-ld";
import { libraryRecipes } from "../lib/recipes";
import { pageOpenGraph } from "../lib/site";
import { recipeListJsonLd } from "../lib/structured-data";

const description = `Search ${libraryRecipes.length} recipes by dish, cuisine, tag or ingredient, look further afield, or import a recipe from any website.`;

export const metadata: Metadata = {
  title: "Discover recipes",
  description,
  alternates: { canonical: "/discover" },
  openGraph: pageOpenGraph({
    url: "/discover",
    title: "Discover recipes · Saffron",
    description,
  }),
};

type Props = {
  searchParams: Promise<{ q?: string; focus?: string }>;
};

/**
 * The query lives in the address bar, and it is read here on the server so both
 * a visitor and a crawler get the shelf before any JavaScript arrives.
 */
export default async function DiscoverPage({ searchParams }: Props) {
  const { q = "", focus } = await searchParams;

  return (
    <>
      <JsonLd data={recipeListJsonLd(libraryRecipes)} />
      <DiscoverPanel initialQuery={q} takeFocus={focus === "1"} />
    </>
  );
}
