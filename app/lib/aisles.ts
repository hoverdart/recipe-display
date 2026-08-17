import type { Aisle } from "./types";
import { normalizeName } from "./measures";

/** Display order: roughly how you walk a shop, fresh things first. */
export const AISLE_ORDER: Aisle[] = [
  "Fruit",
  "Vegetables",
  "Herbs & spices",
  "Poultry",
  "Meat",
  "Fish & seafood",
  "Dairy & eggs",
  "Bakery",
  "Rice, pasta & grains",
  "Tins & jars",
  "Sauces & oils",
  "Pantry & baking",
  "Frozen",
  "Drinks",
  "Other",
];

/** Names that would otherwise be caught by a broader rule below. */
const OVERRIDES: Record<string, Aisle> = {
  salt: "Herbs & spices",
  pepper: "Herbs & spices",
  "salt and pepper": "Herbs & spices",
  "salted butter": "Dairy & eggs",
  "unsalted butter": "Dairy & eggs",
  "cherry tomato": "Vegetables",
  butternut: "Vegetables",
  "butternut squash": "Vegetables",
  "garlic clove": "Vegetables",
  "clove of garlic": "Vegetables",
};

/**
 * Checked in order — the first rule that matches wins, so the specific aisles
 * come first: "chicken stock" is a pantry item while "chicken thighs" is
 * poultry, and "chilli powder" is a spice while a "red chilli" is a vegetable.
 * Needles are matched against the ingredient name as written and against its
 * normalised, singular form.
 */
const RULES: { aisle: Aisle; match: string[] }[] = [
  {
    aisle: "Pantry & baking",
    match: ["stock", "broth", "bouillon", "gravy", "peanut butter", "yeast", "baking powder", "bicarbonate", "cornflour", "cornstarch", "starch", "breadcrumb", "biscuit", "gelatin", "cocoa", "chocolate", "sugar", "syrup", "honey", "vanilla", "flour", "oats", "peanut", "pecan", "walnut", "almond", "cashew", "pistachio", "hazelnut", "pine nut", "raisin", "sultana", "date", "tahini", "dal", "lentil", "polenta", "semolina", "jelly", "marmalade", "jam"],
  },
  {
    aisle: "Herbs & spices",
    match: ["powder", "flakes", "ground ", "black pepper", "white pepper", "peppercorn", "cayenne", "paprika", "cumin", "turmeric", "cinnamon", "cardamom", "cardomom", "nutmeg", "allspice", "clove", "star anise", "saffron", "masala", "bay leaf", "bay leaves", "oregano", "thyme", "rosemary", "sage", "basil", "parsley", "cilantro", "coriander", "chive", "mint", "dill", "tarragon", "seasoning", "bouquet garni", "spice", "sesame", "seeds", "herb"],
  },
  {
    aisle: "Sauces & oils",
    match: ["oil", "vinegar", "soy sauce", "fish sauce", "worcestershire", "hot sauce", "hotsauce", "sriracha", "chilli sauce", "ketchup", "mayonnaise", "mustard", "paste", "sauce", "mirin", "miso", "dressing", "marinade", "tabasco", "harissa"],
  },
  {
    aisle: "Frozen",
    match: ["ice cream", "frozen", "sorbet"],
  },
  {
    aisle: "Tins & jars",
    match: ["chopped tomato", "passata", "puree", "pure", "chickpea", "kidney bean", "black bean", "butter bean", "cannellini", "baked bean", "coconut milk", "coconut cream", "condensed", "evaporated", "olives", "caper", "gherkin", "pickle", "sauerkraut", "tinned", "canned"],
  },
  {
    aisle: "Fish & seafood",
    match: ["salmon", "prawn", "shrimp", "squid", "calamari", "clam", "mussel", "oyster", "scallop", "crab", "lobster", "cod", "haddock", "tuna", "anchov", "sardine", "mackerel", "trout", "sea bass", "tilapia", "fish"],
  },
  {
    aisle: "Poultry",
    match: ["chicken", "turkey", "duck", "poussin", "poultry"],
  },
  {
    aisle: "Meat",
    match: ["beef", "steak", "sirloin", "mince", "pork", "lamb", "bacon", "chorizo", "sausage", "ham", "prosciutto", "pancetta", "salami", "veal", "venison", "brisket", "shin", "oxtail", "pepperoni", "goose fat", "lard", "kidney"],
  },
  {
    aisle: "Dairy & eggs",
    match: ["milk", "butter", "cheese", "cream", "yogurt", "yoghurt", "egg", "paneer", "feta", "mozzarella", "parmesan", "parmigiano", "pecorino", "gruy", "halloumi", "ricotta", "mascarpone", "creme fraiche", "ghee", "curd"],
  },
  {
    aisle: "Fruit",
    match: ["apple", "banana", "berry", "berries", "lemon", "lime", "orange", "apricot", "mango", "peach", "pear", "pineapple", "avocado", "grape", "plum", "melon", "kiwi", "fig", "rhubarb", "passion fruit", "papaya", "pomegranate", "cherry", "juice", "zest"],
  },
  {
    aisle: "Vegetables",
    match: ["tomato", "onion", "shallot", "challot", "garlic", "potato", "carrot", "pepper", "aubergine", "eggplant", "courgette", "zucchini", "squash", "pumpkin", "mushroom", "spinach", "lettuce", "cabbage", "celery", "celeriac", "fennel", "chilli", "chili", "leek", "broccoli", "cauliflower", "pea", "sprout", "bean", "sweetcorn", "corn", "cucumber", "ginger", "kale", "chard", "beetroot", "turnip", "parsnip", "radish", "asparagus", "artichoke", "okra", "vegetable", "greens"],
  },
  {
    aisle: "Bakery",
    match: ["bread", "bun", "naan", "baguette", "tortilla", "pita", "brioche", "roll", "croissant", "muffin", "pastry", "filo", "puff", "sponge"],
  },
  {
    aisle: "Rice, pasta & grains",
    match: ["rice", "pasta", "spaghetti", "penne", "noodle", "lasagne", "lasagna", "macaroni", "fettuccine", "linguine", "tagliatelle", "rigate", "quinoa", "couscous", "bulgur", "freekeh", "barley", "grain", "tortellini", "gnocchi"],
  },
  {
    aisle: "Drinks",
    match: ["wine", "brandy", "sherry", "sake", "beer", "stout", "cider", "rum", "whisky", "vodka", "water", "coffee", "tea", "cordial", "lemonade"],
  },
];

const cache = new Map<string, Aisle>();

/**
 * Works out which part of the shop an ingredient belongs to. Shared by the
 * built-in library and anything imported from the web, so an unfamiliar
 * ingredient still lands somewhere sensible.
 */
export function aisleFor(ingredientName: string): Aisle {
  const raw = ingredientName.toLowerCase().trim();
  const cached = cache.get(raw);
  if (cached) return cached;

  const normalized = normalizeName(ingredientName);
  const aisle =
    OVERRIDES[normalized] ??
    RULES.find((rule) => rule.match.some((needle) => raw.includes(needle) || normalized.includes(needle)))?.aisle ??
    "Other";

  cache.set(raw, aisle);
  return aisle;
}

/** Things you already have by the sink — never worth a line on the list. */
export function isTapWater(ingredientName: string): boolean {
  return /^(?:cold |hot |warm |boiling |iced |ice )?water$/.test(normalizeName(ingredientName));
}

/**
 * A restrained pantry palette for aisle markers. The dots stay within the
 * same paprika, herb, sand, and slate families as the interface instead of
 * introducing a rainbow of unrelated accents.
 */
export const AISLE_HUE: Record<Aisle, string> = {
  Fruit: "14 58% 49%",
  Vegetables: "130 23% 39%",
  "Herbs & spices": "98 25% 37%",
  Poultry: "32 48% 51%",
  Meat: "8 40% 43%",
  "Fish & seafood": "193 28% 42%",
  "Dairy & eggs": "40 42% 57%",
  Bakery: "28 36% 48%",
  "Rice, pasta & grains": "35 28% 47%",
  "Tins & jars": "22 28% 44%",
  "Sauces & oils": "20 42% 43%",
  "Pantry & baking": "31 22% 46%",
  Frozen: "193 25% 53%",
  Drinks: "151 20% 40%",
  Other: "36 8% 48%",
};
