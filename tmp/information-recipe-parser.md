# Web Research — Websites visited: 1/10

Research goal: determine a robust, client-compatible approach for extracting recipe title, ingredients, and instructions from a pasted URL in this Next.js application.

## [1/10] https://schema.org/Recipe
`Recipe` declares `recipeIngredient` as ingredient text (or item lists/property values) and `recipeInstructions` as text, item lists, `HowToStep`, or `HowToSection`. This is the primary interoperable source to parse from JSON-LD rather than site-specific DOM selectors.

## [2/10] https://developers.google.com/search/docs/appearance/structured-data/recipe
Google’s official example places a Recipe object in a `script[type="application/ld+json"]` and uses `name`, `recipeIngredient`, and `recipeInstructions`. Instructions may be strings, `HowToStep` objects, or nested `HowToSection` objects, so extraction must recursively flatten step text and ignore labels/metadata.

## [3/10] https://nextjs.org/docs/app/api-reference/file-conventions/route
Next.js Route Handlers expose standard Request/Response APIs through `route.ts`. A small `POST /api/recipes/extract` route is the appropriate same-origin boundary: the client sends the target URL and the server fetches/parses structured metadata, avoiding browser CORS restrictions.

## [4/10] https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html
A server endpoint that fetches user-supplied URLs has SSRF risk. The extraction route must validate `http`/`https`, reject credentialed URLs and obvious local/private hosts, cap response size/time, and avoid silently following redirects to an unvalidated destination.

## [5/10] https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal/timeout_static
`AbortSignal.timeout()` automatically aborts a fetch after a defined duration. The route can use this with a short timeout to keep recipe imports responsive and return a clear error if a source is unreachable or too slow.

## [6/10] https://nodejs.org/api/globals.html#fetch
Node provides a stable global `fetch` implementation, based on undici. No new runtime HTTP dependency is needed for the route handler; native fetch plus request headers and signal handling are sufficient.

## [7/10] https://www.allrecipes.com/recipe/20171/quick-and-easy-pizza-crust/
A live recipe publisher exposes a clear recipe title, six ingredient lines, and ordered directions. This validates the user-visible target output and reinforces that parser output should preserve source-provided ingredient strings verbatim for downstream grocery normalization.

## [8/10] https://html.spec.whatwg.org/multipage/scripting.html#the-script-element
The HTML standard defines non-JavaScript `script[type]` content as data blocks. JSON-LD is therefore intended to be embedded inline and can be located deterministically by matching `script` elements with `type="application/ld+json"`; a full DOM parser is unnecessary for this narrow, specified extraction.

## [9/10] https://www.w3.org/TR/json-ld/
JSON-LD is JSON-compatible and supports arrays and graph-shaped documents. Extraction should examine standalone objects, arrays, and `@graph` arrays, then select the first object whose `@type` is `Recipe` (including an array of types).

## [10/10] https://portswigger.net/web-security/ssrf
Independent SSRF guidance shows that naive localhost filters are bypassable via alternate IP representations, credentials, DNS, encoding, and redirects. The route will use `URL` parsing, reject credentials, restrict schemes, block obvious local/private hosts, and manually validate any redirect target before fetching it.
