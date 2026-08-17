import { searchTheMealDb } from "@/app/lib/themealdb";

const MIN_QUERY_LENGTH = 2;
const MAX_RESULTS = 12;

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams.get("q")?.trim() ?? "";

  if (query.length < MIN_QUERY_LENGTH) {
    return Response.json({ recipes: [] });
  }

  try {
    const recipes = await searchTheMealDb(query);
    return Response.json({ recipes: recipes.slice(0, MAX_RESULTS) });
  } catch {
    return Response.json(
      { recipes: [], message: "The wider recipe search is not answering right now." },
      { status: 502 },
    );
  }
}
