import { lookupTheMealDb } from "@/app/lib/themealdb";

/**
 * Resolves a recipe that is neither in the built-in library nor saved locally —
 * which is how a shared link to a web search result still opens.
 */
export async function GET(request: Request) {
  const id = new URL(request.url).searchParams.get("id")?.trim() ?? "";

  if (!/^mdb-\d+$/.test(id)) {
    return Response.json({ message: "That recipe id cannot be looked up." }, { status: 400 });
  }

  try {
    const recipe = await lookupTheMealDb(id);
    if (!recipe) return Response.json({ message: "That recipe no longer exists." }, { status: 404 });

    return Response.json({ recipe });
  } catch {
    return Response.json({ message: "The recipe source is not answering right now." }, { status: 502 });
  }
}
