import type { Metadata } from "next";

import { MarketBoard } from "../components/market-board";

export const metadata: Metadata = {
  title: "Market list",
  description: "Every ingredient your menu needs, merged and grouped by aisle or by recipe.",
};

export default function MarketPage() {
  return <MarketBoard />;
}
