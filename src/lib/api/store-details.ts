import { cacheLife, cacheTag } from "next/cache";
import { apiBase } from "@/lib/api/config";
import { STORE_DETAILS_CACHE_TAG } from "@/lib/api/cache-tags";
import { devStoreDetails } from "@/lib/api/dev-checkout";
import { DEFAULT_STORE_DETAILS } from "@/lib/invoice";
import type { StoreDetails } from "@/types/invoice";

/*
 * The seller block printed on customer invoices (B10.8). Laravel while feature "orders" is on:
 *   GET /api/store/details → { data: StoreDetails }
 * Until Laravel has the endpoint (404), the defaults in src/lib/invoice.ts are printed.
 */
export async function getStoreDetails(): Promise<StoreDetails> {
  "use cache";
  cacheLife("hours");
  cacheTag(STORE_DETAILS_CACHE_TAG);
  const baseUrl = apiBase("orders");
  if (baseUrl) {
    const response = await fetch(`${baseUrl}/api/store/details`, { headers: { Accept: "application/json" } });
    if (response.status === 404) return DEFAULT_STORE_DETAILS;
    if (!response.ok) {
      throw new Error(`GET /api/store/details failed with status ${response.status}`);
    }
    return ((await response.json()) as { data: StoreDetails }).data;
  }
  return { ...devStoreDetails() };
}
