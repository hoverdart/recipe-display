import type { Metadata } from "next";

import { MenuBoard } from "./components/menu-board";

export const metadata: Metadata = {
  title: "On the menu",
  description: "The recipes you are cooking this week, and everything they need.",
};

export default function MenuPage() {
  return <MenuBoard />;
}
