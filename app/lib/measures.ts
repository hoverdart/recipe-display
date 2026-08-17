/**
 * Recipe sources write amounts however they like: "250g", "1 ½ tbsp",
 * "2 cloves minced", "Juice of 1", "to taste". These helpers turn those
 * strings into numbers we can scale and add up, and back into words.
 */

type UnitDefinition = {
  /** Amounts only combine inside a family. */
  family: string;
  /** How many base units of the family one of these is worth. */
  base: number;
  /** How the unit is written, singular and plural. */
  one: string;
  many: string;
};

const UNITS: Record<string, UnitDefinition> = {
  g: { family: "mass", base: 1, one: "g", many: "g" },
  kg: { family: "mass", base: 1000, one: "kg", many: "kg" },
  oz: { family: "mass", base: 28.3495, one: "oz", many: "oz" },
  lb: { family: "mass", base: 453.592, one: "lb", many: "lb" },
  ml: { family: "volume", base: 1, one: "ml", many: "ml" },
  l: { family: "volume", base: 1000, one: "l", many: "l" },
  "fl oz": { family: "volume", base: 29.5735, one: "fl oz", many: "fl oz" },
  tsp: { family: "spoon", base: 1, one: "tsp", many: "tsp" },
  tbsp: { family: "spoon", base: 3, one: "tbsp", many: "tbsp" },
  cup: { family: "cup", base: 1, one: "cup", many: "cups" },
  clove: { family: "clove", base: 1, one: "clove", many: "cloves" },
  can: { family: "can", base: 1, one: "can", many: "cans" },
  pinch: { family: "pinch", base: 1, one: "pinch", many: "pinches" },
  dash: { family: "dash", base: 1, one: "dash", many: "dashes" },
  splash: { family: "splash", base: 1, one: "splash", many: "splashes" },
  handful: { family: "handful", base: 1, one: "handful", many: "handfuls" },
  sprig: { family: "sprig", base: 1, one: "sprig", many: "sprigs" },
  bunch: { family: "bunch", base: 1, one: "bunch", many: "bunches" },
  slice: { family: "slice", base: 1, one: "slice", many: "slices" },
  strip: { family: "strip", base: 1, one: "strip", many: "strips" },
  leaf: { family: "leaf", base: 1, one: "leaf", many: "leaves" },
  stick: { family: "stick", base: 1, one: "stick", many: "sticks" },
  sheet: { family: "sheet", base: 1, one: "sheet", many: "sheets" },
  ball: { family: "ball", base: 1, one: "ball", many: "balls" },
  packet: { family: "packet", base: 1, one: "packet", many: "packets" },
  jar: { family: "jar", base: 1, one: "jar", many: "jars" },
  bottle: { family: "bottle", base: 1, one: "bottle", many: "bottles" },
  knob: { family: "knob", base: 1, one: "knob", many: "knobs" },
  glass: { family: "glass", base: 1, one: "glass", many: "glasses" },
  rasher: { family: "rasher", base: 1, one: "rasher", many: "rashers" },
  fillet: { family: "fillet", base: 1, one: "fillet", many: "fillets" },
  /** No unit at all: "2 onions". */
  count: { family: "count", base: 1, one: "", many: "" },
};

/** Every spelling we have actually seen, mapped onto a unit above. */
const UNIT_ALIASES: Record<string, keyof typeof UNITS> = {
  g: "g", gr: "g", gram: "g", grams: "g", gramme: "g", grammes: "g",
  kg: "kg", kilo: "kg", kilos: "kg", kilogram: "kg", kilograms: "kg",
  oz: "oz", ounce: "oz", ounces: "oz",
  lb: "lb", lbs: "lb", pound: "lb", pounds: "lb",
  ml: "ml", milliliter: "ml", milliliters: "ml", millilitre: "ml", millilitres: "ml", cc: "ml",
  l: "l", liter: "l", liters: "l", litre: "l", litres: "l",
  "fl oz": "fl oz", floz: "fl oz",
  tsp: "tsp", tsps: "tsp", teaspoon: "tsp", teaspoons: "tsp",
  tbsp: "tbsp", tbsps: "tbsp", tbs: "tbsp", tbls: "tbsp", tblsp: "tbsp", tblspn: "tbsp",
  tablespoon: "tbsp", tablespoons: "tbsp",
  cup: "cup", cups: "cup",
  clove: "clove", cloves: "clove",
  can: "can", cans: "can", tin: "can", tins: "can",
  pinch: "pinch", pinches: "pinch",
  dash: "dash", dashes: "dash",
  splash: "splash", splashes: "splash",
  handful: "handful", handfuls: "handful",
  sprig: "sprig", sprigs: "sprig",
  bunch: "bunch", bunches: "bunch",
  slice: "slice", slices: "slice", sliced: "slice",
  strip: "strip", strips: "strip",
  leaf: "leaf", leaves: "leaf",
  stick: "stick", sticks: "stick",
  sheet: "sheet", sheets: "sheet",
  ball: "ball", balls: "ball",
  packet: "packet", packets: "packet", package: "packet", packages: "packet", pack: "packet",
  jar: "jar", jars: "jar",
  bottle: "bottle", bottles: "bottle",
  knob: "knob", knobs: "knob",
  glass: "glass", glasses: "glass",
  rasher: "rasher", rashers: "rasher",
  fillet: "fillet", fillets: "fillet",
};

const VULGAR_FRACTIONS: Record<string, string> = {
  "½": "1/2", "⅓": "1/3", "⅔": "2/3", "¼": "1/4", "¾": "3/4",
  "⅕": "1/5", "⅖": "2/5", "⅗": "3/5", "⅘": "4/5",
  "⅙": "1/6", "⅚": "5/6", "⅛": "1/8", "⅜": "3/8", "⅝": "5/8", "⅞": "7/8",
};

const NICE_FRACTIONS: [number, string][] = [
  [1 / 8, "⅛"], [1 / 4, "¼"], [1 / 3, "⅓"], [3 / 8, "⅜"], [1 / 2, "½"],
  [5 / 8, "⅝"], [2 / 3, "⅔"], [3 / 4, "¾"], [7 / 8, "⅞"],
];

/** Metric equivalents used by the recipe page's metric toggle. */
const METRIC_VOLUME: Record<string, number> = { tsp: 5, tbsp: 15, cup: 240, "fl oz": 29.5735 };

export type ParsedMeasure = {
  quantity: number | null;
  unit: keyof typeof UNITS | null;
  /** Words the source added around the amount, e.g. "finely chopped". */
  note: string;
  /** True when the source gave a range such as "3-4". */
  approximate: boolean;
};

const QUANTITY_PATTERN =
  /(\d+\s+\d+\s*\/\s*\d+|\d+\s*\/\s*\d+|\d+(?:\.\d+)?)(?:\s*(?:-|–|to)\s*(\d+(?:\.\d+)?))?/;

function expandFractions(value: string): string {
  let expanded = value;
  for (const [glyph, fraction] of Object.entries(VULGAR_FRACTIONS)) {
    // "1½" and "1 ½" both mean one and a half.
    expanded = expanded.replaceAll(glyph, ` ${fraction} `);
  }
  return expanded.replace(/\s+/g, " ").trim();
}

function toNumber(raw: string): number {
  const cleaned = raw.replace(/\s*\/\s*/g, "/").trim();
  const mixed = cleaned.match(/^(\d+)\s+(\d+)\/(\d+)$/);
  if (mixed) return Number(mixed[1]) + Number(mixed[2]) / Number(mixed[3]);

  const fraction = cleaned.match(/^(\d+)\/(\d+)$/);
  if (fraction) return Number(fraction[1]) / Number(fraction[2]);

  return Number(cleaned);
}

function cleanNote(note: string): string {
  return note
    .replace(/\s+/g, " ")
    .replace(/^[\s,·+-]+|[\s,·+-]+$/g, "")
    .replace(/^(?:of|a|an)\s+/i, "")
    .trim();
}

/** Reads one source measure string into a number, a unit and leftover words. */
export function parseMeasure(measure: string): ParsedMeasure {
  const text = expandFractions(measure ?? "");
  if (!text) return { quantity: null, unit: null, note: "", approximate: false };

  const match = text.match(QUANTITY_PATTERN);
  if (!match || match.index === undefined) {
    return { quantity: null, unit: null, note: cleanNote(text), approximate: false };
  }

  const quantity = toNumber(match[1]);
  const before = text.slice(0, match.index);
  const after = text.slice(match.index + match[0].length);

  // The unit, if there is one, follows the number: "250 g", "2 cloves minced".
  const unitMatch = after.match(/^\s*([a-zA-Z]+\.?(?:\s+oz)?)/);
  const candidate = unitMatch?.[1].replace(/\.$/, "").toLowerCase() ?? "";
  const unit = UNIT_ALIASES[candidate];

  const rest = unit ? after.slice(unitMatch?.[0].length ?? 0) : after;
  const note = cleanNote(`${before} ${rest}`);

  return {
    quantity: Number.isFinite(quantity) ? quantity : null,
    unit: unit ?? (Number.isFinite(quantity) ? "count" : null),
    note,
    approximate: Boolean(match[2]),
  };
}

/**
 * Splits a written ingredient line into an amount and a name, the way the
 * library stores them: "2 tbsp olive oil" → { measure: "2 tbsp", name: "olive
 * oil" }. Used for recipes imported from a website.
 */
export function splitIngredientLine(line: string): { name: string; measure: string } {
  const text = expandFractions(line.replace(/\s+/g, " ").trim());
  if (!text) return { name: "", measure: "" };

  const leading = text.match(
    new RegExp(`^(${QUANTITY_PATTERN.source})\\s*([a-zA-Z]+\\.?)?\\s*(?:of\\s+)?(.*)$`),
  );

  if (leading) {
    const [, quantity, , , unitWord = "", rest = ""] = leading;
    const unitKey = unitWord.replace(/\.$/, "").toLowerCase();
    const unit = UNIT_ALIASES[unitKey];
    const measure = unit ? `${quantity} ${unitWord}` : quantity;
    const name = (unit ? rest : `${unitWord} ${rest}`).replace(/\s+/g, " ").trim();
    if (name) return { name, measure: measure.trim() };
  }

  // "Pinch of salt", "Handful of parsley".
  const unitFirst = text.match(/^([a-zA-Z]+)\s+of\s+(.*)$/);
  if (unitFirst && UNIT_ALIASES[unitFirst[1].toLowerCase()]) {
    return { name: unitFirst[2].trim(), measure: unitFirst[1] };
  }

  return { name: text, measure: "" };
}

function round(value: number, step: number): number {
  return Math.round(value / step) * step;
}

function formatNumber(value: number, { fractions }: { fractions: boolean }): string {
  if (!Number.isFinite(value)) return "";

  const whole = Math.floor(value + 1e-9);
  const remainder = value - whole;

  if (fractions && remainder > 0.02) {
    const nearest = NICE_FRACTIONS.find(([size]) => Math.abs(remainder - size) < 0.03);
    if (nearest) return whole ? `${whole}${nearest[1]}` : nearest[1];
  }

  const rounded = Math.round(value * 100) / 100;
  return String(rounded);
}

/** Turns an amount in a family's base units back into words. */
function formatFamily(family: string, total: number, metric: boolean): string {
  if (family === "mass") {
    return total >= 1000
      ? `${formatNumber(Math.round(total / 100) / 10, { fractions: false })} kg`
      : `${formatNumber(round(total, 1), { fractions: false })} g`;
  }

  if (family === "volume") {
    return total >= 1000
      ? `${formatNumber(Math.round(total / 100) / 10, { fractions: false })} l`
      : `${formatNumber(round(total, 1), { fractions: false })} ml`;
  }

  if (metric && METRIC_VOLUME[family === "spoon" ? "tsp" : family]) {
    const millilitres = total * METRIC_VOLUME[family === "spoon" ? "tsp" : family];
    return formatFamily("volume", millilitres, false);
  }

  if (family === "spoon") {
    return total >= 3 && Math.abs(total / 3 - Math.round((total / 3) * 4) / 4) < 0.01
      ? `${formatNumber(total / 3, { fractions: true })} tbsp`
      : `${formatNumber(total, { fractions: true })} tsp`;
  }

  const definition = Object.values(UNITS).find((unit) => unit.family === family);
  const label = !definition ? "" : total > 1 ? definition.many : definition.one;
  const amount = formatNumber(total, { fractions: family === "cup" });
  return label ? `${amount} ${label}` : amount;
}

/** One parsed measure, scaled and written out again — "375 g", "1½ tbsp". */
export function formatMeasure(parsed: ParsedMeasure, scale = 1, metric = false): string {
  if (parsed.quantity === null || !parsed.unit) return parsed.note;

  const definition = UNITS[parsed.unit];
  const total = parsed.quantity * definition.base * scale;
  const amount = formatFamily(definition.family, total, metric);
  const approximate = parsed.approximate ? "about " : "";

  // "Juice of 1 lemon" reads back to front compared with "500 g, chopped".
  if (/\bof$/i.test(parsed.note)) return `${parsed.note} ${approximate}${amount}`.trim();

  return parsed.note ? `${approximate}${amount}, ${parsed.note}` : `${approximate}${amount}`;
}

export type MeasureTotals = {
  /** Base-unit totals keyed by family. */
  families: Map<string, number>;
  notes: string[];
};

export function emptyTotals(): MeasureTotals {
  return { families: new Map(), notes: [] };
}

export function addMeasure(totals: MeasureTotals, measure: string, scale: number): MeasureTotals {
  const parsed = parseMeasure(measure);

  if (parsed.quantity !== null && parsed.unit) {
    const { family, base } = UNITS[parsed.unit];
    totals.families.set(family, (totals.families.get(family) ?? 0) + parsed.quantity * base * scale);
  }

  const note = parsed.note.toLowerCase();
  if (note && !totals.notes.includes(note)) totals.notes.push(note);

  return totals;
}

/** "750 g", "3 tbsp + 1 cup", or "" when nothing was countable. */
export function formatTotals(totals: MeasureTotals, metric = false): string {
  return Array.from(totals.families.entries())
    .filter(([, total]) => total > 0)
    .map(([family, total]) => formatFamily(family, total, metric))
    .join(" + ");
}

const NOISE_NOTES = new Set(["chopped", "sliced", "diced", "minced", "peeled", "crushed", "grated", "large", "medium", "small", "fresh", "finely"]);

/** Keeps the notes that tell you something at the shop ("to taste", "ripe"). */
export function usefulNotes(totals: MeasureTotals): string | undefined {
  const notes = totals.notes.filter((note) => note.length > 1 && !NOISE_NOTES.has(note));
  return notes.length ? notes.slice(0, 2).join(", ") : undefined;
}

/**
 * Words that describe what you do to an ingredient, not which one it is, so
 * "garlic cloves crushed" and "garlic" end up on the same shopping line.
 *
 * Deliberately conservative: "chopped", "diced" and "sliced" stay, because
 * chopped tomatoes in a tin are not the same shop item as fresh ones.
 */
const PREPARATION_WORDS = new Set([
  "crushed", "minced", "peeled", "halved", "quartered", "beaten", "softened",
  "melted", "cubed", "shredded", "trimmed", "drained", "rinsed", "finely",
  "roughly", "freshly", "thinly", "large", "small", "medium", "extra",
]);

/** Trailing notes that belong on the recipe, not on the list. */
const TRAILING_NOTES = /\s+(?:plus\s+extra\s+to\s+serve|to\s+serve|to\s+taste|to\s+garnish|for\s+garnish|optional)\b.*$/;

/**
 * Ingredient names arrive in every casing and both numbers ("Onion", "onions"),
 * so they are folded together before amounts are merged.
 */
export function normalizeName(name: string): string {
  const cleaned = name
    .toLowerCase()
    .replace(/\(.*?\)/g, " ")
    .replace(/[^a-z\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(TRAILING_NOTES, "");

  const words = cleaned.split(" ").filter((word) => word && !PREPARATION_WORDS.has(word));
  const last = words.pop() ?? "";
  return [...words, singularize(last)].join(" ").trim();
}

/** Rough English singular, good enough to fold "tomatoes" onto "tomato". */
export function singularize(word: string): string {
  if (word.length < 4) return word;
  if (/(?:ss|us|is)$/.test(word)) return word;
  if (word.endsWith("ies")) return `${word.slice(0, -3)}y`;
  if (word.endsWith("oes")) return word.slice(0, -2);
  if (/(?:ch|sh|s|x|z)es$/.test(word)) return word.slice(0, -2);
  if (word.endsWith("s")) return word.slice(0, -1);
  return word;
}

const DURATION_PATTERN =
  /(\d+(?:\.\d+)?)\s*(?:-|–|to)?\s*(\d+(?:\.\d+)?)?\s*(hours?|hrs?|minutes?|mins?|seconds?|secs?)\b/gi;

export type StepDuration = { label: string; ms: number };

/**
 * Finds the times mentioned in a method step so the recipe page can offer a
 * one-tap timer: "simmer for 20 minutes" → a 20 minute timer.
 */
export function extractDurations(step: string): StepDuration[] {
  const found = new Map<number, StepDuration>();

  for (const match of step.matchAll(DURATION_PATTERN)) {
    // On a range, time the shorter end so you check the pan early.
    const amount = Number(match[1]);
    if (!Number.isFinite(amount) || amount <= 0) continue;

    const unit = match[3].toLowerCase();
    const ms = unit.startsWith("h") ? amount * 3_600_000 : unit.startsWith("m") ? amount * 60_000 : amount * 1000;
    if (ms < 10_000 || ms > 12 * 3_600_000) continue;

    const label = unit.startsWith("h")
      ? `${formatNumber(amount, { fractions: true })} hr`
      : unit.startsWith("m")
        ? `${amount} min`
        : `${amount} sec`;

    found.set(ms, { label, ms });
  }

  return Array.from(found.values());
}

/** "1:05:09" for the timer readouts. */
export function formatDuration(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  const pad = (value: number) => String(value).padStart(2, "0");

  return hours ? `${hours}:${pad(minutes)}:${pad(seconds)}` : `${minutes}:${pad(seconds)}`;
}
