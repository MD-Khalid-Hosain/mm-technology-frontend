import { createHash, timingSafeEqual } from "node:crypto";
import { revalidateTag } from "next/cache";
import type { NextRequest } from "next/server";
import { CATALOG_CACHE_TAG } from "@/lib/api/cache-tags";

/*
 * Laravel's revalidation webhook (docs/backend-prompts.md, B10):
 *   POST /api/revalidate   header x-revalidate-secret: <REVALIDATE_SECRET>
 *                          JSON { tags: string[] }  e.g. { "tags": ["catalog"] }
 *   → 200 { revalidated: string[] } | 400 (bad body) | 401 (wrong secret) | 503 (secret not set)
 * Admin saves made through this site already call updateTag(); this covers changes Laravel
 * makes on its own (imports, stock from orders, artisan commands).
 */

/** Tags Laravel may revalidate; anything else is ignored. */
const KNOWN_TAGS = new Set<string>([CATALOG_CACHE_TAG]);

/** Constant-time comparison (hashing first makes the lengths equal). */
function sameSecret(given: string, expected: string) {
  const digest = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(digest(given), digest(expected));
}

export async function POST(request: NextRequest) {
  const secret = process.env.REVALIDATE_SECRET?.trim();
  if (!secret) {
    return Response.json({ message: "Revalidation is not configured." }, { status: 503 });
  }
  if (!sameSecret(request.headers.get("x-revalidate-secret") ?? "", secret)) {
    return Response.json({ message: "Invalid revalidation secret." }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as { tags?: unknown } | null;
  if (!body || !Array.isArray(body.tags) || !body.tags.every((tag) => typeof tag === "string")) {
    return Response.json({ message: "Send JSON { tags: string[] }." }, { status: 400 });
  }

  const revalidated = [...new Set(body.tags as string[])].filter((tag) => KNOWN_TAGS.has(tag));
  for (const tag of revalidated) {
    // Stale-while-revalidate: the next visit triggers the refresh.
    revalidateTag(tag, "max");
  }
  return Response.json({ revalidated });
}
