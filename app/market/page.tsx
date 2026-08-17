import type { Metadata } from "next";

import { MarketBoard } from "../components/market-board";
import { pageOpenGraph } from "../lib/site";

const description =
  "Every ingredient this week's recipes need, added together and grouped by aisle, by recipe, or A to Z.";

export const metadata: Metadata = {
  title: "Market list",
  description,
  alternates: { canonical: "/market" },
  openGraph: pageOpenGraph({
    url: "/market",
    title: "Market list · Saffron",
    description,
  }),
};

export default function MarketPage() {
  return <MarketBoard />;
}
