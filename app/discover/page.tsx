import type { Metadata } from "next";
import { Suspense } from "react";

import { DiscoverPanel } from "../components/discover-panel";

export const metadata: Metadata = {
  title: "Discover",
  description: "Search the pantry shelf, look further afield, or import a recipe from any website.",
};

export default function DiscoverPage() {
  return (
    // The panel reads ?q= from the address bar, which needs a boundary here.
    <Suspense fallback={<div className="loading">Opening the shelf…</div>}>
      <DiscoverPanel />
    </Suspense>
  );
}
