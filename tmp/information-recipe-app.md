# Web Research — Websites visited: 10/10

## [1/10] https://nextjs.org/docs/app/getting-started/css
- Current Next.js documentation confirms App Router supports importing global CSS from the root layout and documents the Tailwind CSS setup already present in this repository.

## [2/10] https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage
- `localStorage` persists origin-scoped string data across browser sessions; browser settings may disallow persistence, so client persistence should be optional and guarded.

## [3/10] https://www.w3.org/WAI/WCAG21/Understanding/contrast-minimum.html
- WCAG AA requires at least 4.5:1 contrast for regular text and 3:1 for large text; the interface should preserve usable contrast despite its warm palette.

## [4/10] https://schema.org/Recipe
- Recipe structured data commonly exposes title, ingredient text, yield, category, cuisine, prep/cook/total time, and instructions; the local recipe model should retain these user-meaningful fields.

## [5/10] https://www.allrecipes.com/
- Allrecipes presents ingredient-oriented search, recipe cards, time indicators, categories, ratings, and save actions. The product should offer a clear search path and concise recipe cards without copying its visual treatment.

## [6/10] https://web.dev/articles/prefers-reduced-motion
- Decorative motion should honor `prefers-reduced-motion`; feedback motion can be useful, but nonessential animation should be disabled when a user asks for reduced motion.

## [7/10] https://react.dev/reference/react/useState
- React state updates should replace array and object values rather than mutating them; functional updates are appropriate for actions derived from prior shopping-list state.

## [8/10] https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/prefers-reduced-motion
- `prefers-reduced-motion` is broadly available and its `reduce` value represents a request to minimize non-essential motion; it will be handled through a global CSS override.

## [9/10] https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/
- If a modal is implemented, it must contain focus, provide an explicit close affordance, and return focus after closing. A full-screen panel or standard inline form avoids a poorly implemented dialog.

## [10/10] https://www.seriouseats.com/
- Recipe cards remain scannable when concise time, tag, save, and ingredient cues are visible. This supports a compact recipe shelf plus an always-available grocery list.

