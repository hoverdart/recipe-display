import type { Metadata } from "next";

import { JsonLd } from "./components/json-ld";
import { MenuBoard } from "./components/menu-board";
import { pageOpenGraph } from "./lib/site";
import { websiteJsonLd } from "./lib/structured-data";

export const metadata: Metadata = {
  title: { absolute: "Saffron · what I'm cooking this week" },
  description:
    "The recipes you are cooking this week, what each one needs, and how far through the shopping you are.",
  alternates: { canonical: "/" },
  openGraph: pageOpenGraph({
    url: "/",
    title: "This week · Saffron",
    description: "The recipes you are cooking this week, and everything they need.",
  }),
};

export default function MenuPage() {
  return (
    <>
      <JsonLd data={websiteJsonLd()} />
      <MenuBoard />
    </>
  );
}
