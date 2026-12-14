import { apiBase } from "@/lib/api/config";
import { cacheLife, cacheTag } from "next/cache";
import { CATALOG_CACHE_TAG } from "@/lib/api/cache-tags";
import { builderGroups } from "@/data/pcBuilder";
import { devStore } from "@/lib/api/account";
import { getProductsByCategory, listProducts } from "@/lib/api/catalog";
import { listingQueryToSearch } from "@/lib/listing";
import { COMPAT_PEERS, compatIssue, compatOf, peerParam, toBuilderProduct } from "@/lib/pc-compat";
import type { ListingQuery } from "@/types/listing";
import type {
  BuilderComponent,
  BuilderComponentKey,
  BuilderGroup,
  BuilderListing,
  BuilderSelection,
} from "@/types/pc-builder";
import type { Product } from "@/types/product";

/*
 * PC Builder data access. With feature "pc-builder" on (src/lib/api/config.ts)
 * it reads the Laravel API (docs/backend-prompts.md B7); otherwise the mock
 * slots in src/data/pcBuilder.ts over the catalogue (development only).
 *   GET  /api/pc-builder/components
 *   GET  /api/pc-builder/components/{key}/products?with_processor=&with_motherboard=&with_ram=&{listing query}
 *   POST /api/pc-builds   (Bearer token) { items: [{ component, product_id }] }
 */

/** GET `/api${path}` from Laravel; null on 404. */
async function builderGet<T>(base: string, path: string): Promise<T | null> {
  const response = await fetch(`${base}/api${path}`, { headers: { Accept: "application/json" } });
  if (response.status === 404) {
    return null;
  }
  if (!response.ok) {
    throw new Error(`PC Builder API GET ${path} failed with status ${response.status}`);
  }
  return (await response.json()) as T;
}

const AVAILABLE_FIRST: Record<Product["stockStatus"], number> = {
  in_stock: 0,
  pre_order: 1,
  upcoming: 2,
  out_of_stock: 3,
};

/**
 * The builder's slots, grouped. From Laravel, `required` and `dependsOn` are
 * left out when not set, and `categorySlugs` lists only categories the store shows.
 */
export async function getBuilderGroups(): Promise<BuilderGroup[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(CATALOG_CACHE_TAG);
  const base = apiBase("pc-builder");
  if (base) {
    return (await builderGet<{ data: BuilderGroup[] }>(base, "/pc-builder/components"))?.data ?? [];
  }
  return builderGroups;
}

export async function findBuilderComponent(key: string): Promise<BuilderComponent | undefined> {
  const groups = await getBuilderGroups();
  return groups.flatMap((group) => group.components).find((component) => component.key === key);
}

/** A product listed in a builder slot's categories (catalogue ids, so it works with Laravel and the mock). */
async function findSlotProduct(key: BuilderComponentKey, productId: string): Promise<Product | undefined> {
  const component = await findBuilderComponent(key);
  if (!component) {
    return undefined;
  }
  const lists = await Promise.all(component.categorySlugs.map((slug) => getProductsByCategory(slug)));
  return lists.flat().find((product) => product.id === productId);
}

/** Product ids of the chosen peers, read from `with_processor=…` style params. */
export function parsePeerIds(
  key: BuilderComponentKey,
  params: Record<string, string | string[] | undefined>,
): Partial<Record<BuilderComponentKey, string>> {
  const ids: Partial<Record<BuilderComponentKey, string>> = {};
  for (const peer of COMPAT_PEERS[key] ?? []) {
    const raw = params[peerParam(peer)];
    const id = Array.isArray(raw) ? raw[0] : raw;
    if (id && /^[a-z0-9-]{1,60}$/i.test(id)) {
      ids[peer] = id;
    }
  }
  return ids;
}

/**
 * The "Choose component" listing for one slot: facets, filters, sort and
 * pagination over the slot's categories. When peers are chosen (e.g. a
 * processor for the motherboard slot) only compatible products are listed,
 * available ones first. Null for an unknown slot.
 */
export async function getBuilderListing(
  key: BuilderComponentKey,
  peerIds: Partial<Record<BuilderComponentKey, string>>,
  query: ListingQuery,
): Promise<BuilderListing | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag(CATALOG_CACHE_TAG);

  const base = apiBase("pc-builder");
  if (base) {
    // Only the peers this slot is checked against; Laravel filters and orders the products.
    const peers: Record<string, string> = {};
    for (const peer of COMPAT_PEERS[key] ?? []) {
      const id = peerIds[peer];
      if (id) {
        peers[peerParam(peer)] = id;
      }
    }
    return builderGet<BuilderListing>(
      base,
      `/pc-builder/components/${encodeURIComponent(key)}/products${listingQueryToSearch(query, peers)}`,
    );
  }

  const component = await findBuilderComponent(key);
  if (!component) {
    return null;
  }

  const lists = await Promise.all(component.categorySlugs.map((slug) => getProductsByCategory(slug)));
  const unique = new Map(lists.flat().map((product) => [product.id, product]));

  const build: BuilderSelection = {};
  for (const peer of COMPAT_PEERS[key] ?? []) {
    const peerId = peerIds[peer];
    const product = peerId ? await findSlotProduct(peer, peerId) : undefined;
    if (product) {
      build[peer] = toBuilderProduct(product);
    }
  }

  // "Default" order: available first, then cheapest.
  const candidates = [...unique.values()]
    .filter((product) => compatIssue(key, { compat: compatOf(product) }, build) === null)
    .sort((a, b) => AVAILABLE_FIRST[a.stockStatus] - AVAILABLE_FIRST[b.stockStatus] || a.price - b.price);

  const considered = Object.values(build).filter((product) => product.compat);
  const compatibleWith = considered.length
    ? considered
        .map((product) => {
          const detail =
            key === "ram"
              ? (product.compat?.memoryType ?? product.compat?.memorySupport?.join("/"))
              : product.compat?.socket;
          return detail ? `${product.name} (${detail})` : product.name;
        })
        .join(" and ")
    : undefined;

  return { ...listProducts(candidates, query), compatibleWith };
}

/** Saves a build to the customer's account. Throws when the API fails. */
export async function saveCustomerBuild(
  token: string,
  customerId: string,
  items: { component: BuilderComponentKey; productId: string }[],
): Promise<{ id: string }> {
  const baseUrl = apiBase("pc-builder");
  if (baseUrl) {
    const response = await fetch(`${baseUrl}/api/pc-builds`, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        items: items.map((item) => ({ component: item.component, product_id: item.productId })),
      }),
      cache: "no-store",
    });
    if (!response.ok) {
      throw new Error(`Save build failed with status ${response.status}`);
    }
    return (await response.json()) as { id: string };
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error("The Laravel API is not configured for the PC Builder (API_BASE_URL / API_FEATURES)");
  }

  // Development mock: keep the build (with product snapshots) for "Saved PC Builds".
  // Keyed by the signed-in customer, so it also works while "auth" already uses Laravel.
  const found = await Promise.all(
    items.map(async (item) => ({
      product: await findSlotProduct(item.component, item.productId),
      component: await findBuilderComponent(item.component),
    })),
  );
  const saved = found.flatMap(({ product, component }) =>
    product && component
      ? [{ component: component.label, productId: product.id, name: product.name, price: product.price }]
      : [],
  );
  const build = {
    id: `demo-${crypto.randomUUID()}`,
    createdAt: new Date().toISOString(),
    total: saved.reduce((sum, item) => sum + item.price, 0),
    items: saved,
  };
  devStore(customerId).builds.unshift(build);
  return { id: build.id };
}
