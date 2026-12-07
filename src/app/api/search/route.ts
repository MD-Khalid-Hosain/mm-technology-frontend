import type { NextRequest } from "next/server";
import { getSearchSuggestions } from "@/lib/api/catalog";
import { SEARCH_MIN_LENGTH } from "@/lib/site";

/** Live search suggestions for the header search box: GET /api/search?q=… */
export async function GET(request: NextRequest) {
  const query = (request.nextUrl.searchParams.get("q") ?? "").trim().slice(0, 100);
  if (query.length < SEARCH_MIN_LENGTH) {
    return Response.json({ query, total: 0, items: [] });
  }
  return Response.json(await getSearchSuggestions(query));
}
