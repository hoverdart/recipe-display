import { splitIngredientLine } from "@/app/lib/measures";
import type { Recipe } from "@/app/lib/types";

const FETCH_TIMEOUT_MS = 8_000;
const MAX_HTML_BYTES = 1_500_000;
const MAX_REDIRECTS = 3;

type JsonRecord = Record<string, unknown>;

class ExtractionError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

function cleanText(value: string): string {
  return value
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCodePoint(Number(code)))
    .replace(/&#x([\da-f]+);/gi, (_, code: string) => String.fromCodePoint(Number.parseInt(code, 16)))
    .replace(/\s+/g, " ")
    .trim();
}

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function hasRecipeType(value: unknown): boolean {
  const types = Array.isArray(value) ? value : [value];
  return types.some(
    (type) => typeof type === "string" && (type === "Recipe" || type.endsWith("/Recipe")),
  );
}

function collectNodes(value: unknown): JsonRecord[] {
  if (Array.isArray(value)) return value.flatMap(collectNodes);
  if (!isRecord(value)) return [];

  return [value, ...collectNodes(value["@graph"]), ...collectNodes(value.mainEntity)];
}

function textValues(value: unknown): string[] {
  if (typeof value === "string" || typeof value === "number") {
    const text = cleanText(String(value));
    return text ? [text] : [];
  }

  if (Array.isArray(value)) return value.flatMap(textValues);
  if (!isRecord(value)) return [];

  return textValues(value.text ?? value.name ?? value.value ?? value.itemListElement);
}

function instructionValues(value: unknown): string[] {
  if (typeof value === "string") {
    const text = cleanText(value);
    return text ? [text] : [];
  }

  if (Array.isArray(value)) return value.flatMap(instructionValues);
  if (!isRecord(value)) return [];

  const nestedSteps = value.itemListElement ?? value.step;
  const steps = instructionValues(nestedSteps);
  if (steps.length) return steps;

  return instructionValues(value.text ?? value.name);
}

function unique(values: string[]): string[] {
  return Array.from(new Set(values.map((value) => value.trim()).filter(Boolean)));
}

function formatDuration(value: unknown): string {
  const duration = textValues(value)[0];
  if (!duration) return "Time unknown";

  const match = duration.match(/^P(?:\d+D)?T(?:(\d+)H)?(?:(\d+)M)?$/i);
  if (!match) return duration;

  const [, hours, minutes] = match;
  if (!hours && !minutes) return "Time unknown";
  return [hours && `${hours} hr`, minutes && `${minutes} min`].filter(Boolean).join(" ");
}

function normalizeUrl(rawUrl: string): URL {
  const normalized = rawUrl.trim().match(/^https?:\/\//i) ? rawUrl.trim() : `https://${rawUrl.trim()}`;

  let url: URL;
  try {
    url = new URL(normalized);
  } catch {
    throw new ExtractionError("Enter a valid recipe website address.", 400);
  }

  if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) {
    throw new ExtractionError("Use a public http or https recipe link.", 400);
  }

  if (isUnsafeHost(url.hostname)) {
    throw new ExtractionError("That address cannot be imported.", 400);
  }

  return url;
}

function isUnsafeHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    host === "metadata.google.internal"
  ) {
    return true;
  }

  const ipv4 = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4) {
    const octets = ipv4.slice(1).map(Number);
    if (octets.some((octet) => octet > 255)) return true;

    const [first, second] = octets;
    return (
      first === 0 ||
      first === 10 ||
      first === 127 ||
      first >= 224 ||
      (first === 100 && second >= 64 && second <= 127) ||
      (first === 169 && second === 254) ||
      (first === 172 && second >= 16 && second <= 31) ||
      (first === 192 && second === 168) ||
      (first === 198 && (second === 18 || second === 19))
    );
  }

  return (
    host === "::" ||
    host === "::1" ||
    host.startsWith("fc") ||
    host.startsWith("fd") ||
    host.startsWith("fe8") ||
    host.startsWith("fe9") ||
    host.startsWith("fea") ||
    host.startsWith("feb") ||
    host.startsWith("::ffff:")
  );
}

async function readLimitedHtml(response: Response): Promise<string> {
  if (!response.body) return "";

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let bytesRead = 0;
  let html = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    bytesRead += value.byteLength;
    if (bytesRead > MAX_HTML_BYTES) {
      await reader.cancel();
      throw new ExtractionError("That recipe page is too large to import.", 413);
    }

    html += decoder.decode(value, { stream: true });
  }

  return html + decoder.decode();
}

async function fetchRecipePage(initialUrl: URL): Promise<{ html: string; url: URL }> {
  let url = initialUrl;

  for (let redirectCount = 0; redirectCount <= MAX_REDIRECTS; redirectCount += 1) {
    let response: Response;
    try {
      response = await fetch(url, {
        cache: "no-store",
        redirect: "manual",
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
        headers: {
          Accept: "text/html,application/xhtml+xml",
          "User-Agent": "SaffronRecipeImporter/1.0",
        },
      });
    } catch {
      throw new ExtractionError("We could not reach that recipe site. Try another link.", 502);
    }

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get("location");
      if (!location) throw new ExtractionError("That recipe site sent an invalid redirect.", 502);
      if (redirectCount === MAX_REDIRECTS) throw new ExtractionError("That recipe link redirects too many times.", 400);
      url = normalizeUrl(new URL(location, url).toString());
      continue;
    }

    if (!response.ok) {
      throw new ExtractionError("We could not open that recipe page. Try another link.", 502);
    }

    const contentType = response.headers.get("content-type") ?? "";
    if (!contentType.includes("text/html") && !contentType.includes("application/xhtml+xml")) {
      throw new ExtractionError("That link does not point to a recipe webpage.", 400);
    }

    return { html: await readLimitedHtml(response), url };
  }

  throw new ExtractionError("We could not follow that recipe link.", 502);
}

function findRecipeJsonLd(html: string): JsonRecord | null {
  const scriptPattern = /<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi;
  let match: RegExpExecArray | null;

  while ((match = scriptPattern.exec(html))) {
    const [, attributes, content] = match;
    if (!/\btype\s*=\s*(?:"application\/ld\+json(?:\s*;[^"]*)?"|'application\/ld\+json(?:\s*;[^']*)?'|application\/ld\+json\b)/i.test(attributes)) {
      continue;
    }

    try {
      const data = JSON.parse(content.replace(/^\s*<!--|-->\s*$/g, "").trim()) as unknown;
      const recipe = collectNodes(data).find((node) => hasRecipeType(node["@type"]));
      if (recipe) return recipe;
    } catch {
      // A page can contain unrelated malformed JSON-LD. Continue with the next data block.
    }
  }

  return null;
}

/** JSON-LD images come as a string, a list, or an ImageObject. */
function imageUrl(value: unknown, sourceUrl: URL): string | undefined {
  const candidates = (Array.isArray(value) ? value : [value]).flatMap((item) => {
    if (typeof item === "string") return [item];
    if (isRecord(item) && typeof item.url === "string") return [item.url];
    return [];
  });

  for (const candidate of candidates) {
    try {
      const resolved = new URL(candidate, sourceUrl);
      if (resolved.protocol === "https:" || resolved.protocol === "http:") return resolved.toString();
    } catch {
      // Skip anything that is not a usable address.
    }
  }

  return undefined;
}

/** A short, stable id from the address, so re-importing does not duplicate. */
function idForUrl(sourceUrl: URL): string {
  const key = `${sourceUrl.hostname}${sourceUrl.pathname}`.replace(/\/$/, "");
  let hash = 0;
  for (const character of key) hash = (hash * 31 + character.charCodeAt(0)) | 0;
  return `import-${Math.abs(hash).toString(36)}`;
}

function extractRecipe(recipe: JsonRecord, sourceUrl: URL): Recipe {
  const title = textValues(recipe.name)[0] ?? "";
  const ingredientLines = unique(textValues(recipe.recipeIngredient));
  const steps = unique(instructionValues(recipe.recipeInstructions));

  if (!title || !ingredientLines.length || !steps.length) {
    throw new ExtractionError(
      "We found the page, but it does not publish a complete recipe we can import.",
      422,
    );
  }

  const time = formatDuration(recipe.totalTime ?? recipe.cookTime ?? recipe.prepTime);
  const servings = textValues(recipe.recipeYield)[0];

  return {
    id: idForUrl(sourceUrl),
    title,
    origin: "import",
    ingredients: ingredientLines.map(splitIngredientLine),
    steps,
    tags: unique(textValues(recipe.keywords).flatMap((keyword) => keyword.split(","))).slice(0, 6),
    image: imageUrl(recipe.image, sourceUrl),
    category: textValues(recipe.recipeCategory)[0],
    cuisine: textValues(recipe.recipeCuisine)[0],
    time: time === "Time unknown" ? undefined : time,
    servings: servings ? (/\d/.test(servings) && !/serv|piece|slice|makes/i.test(servings) ? `Serves ${servings}` : servings) : undefined,
    sourceName: sourceUrl.hostname.replace(/^www\./i, ""),
    sourceUrl: sourceUrl.toString(),
  };
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { url?: unknown };
    if (typeof body.url !== "string" || !body.url.trim()) {
      throw new ExtractionError("Paste a recipe website address first.", 400);
    }

    const initialUrl = normalizeUrl(body.url);
    const page = await fetchRecipePage(initialUrl);
    const recipe = findRecipeJsonLd(page.html);
    if (!recipe) {
      throw new ExtractionError("We could not find recipe details on that page.", 422);
    }

    return Response.json({ recipe: extractRecipe(recipe, page.url) });
  } catch (error) {
    if (error instanceof ExtractionError) {
      return Response.json({ message: error.message }, { status: error.status });
    }

    return Response.json({ message: "We could not import that recipe. Try another link." }, { status: 500 });
  }
}
