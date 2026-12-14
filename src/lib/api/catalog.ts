import { cacheLife, cacheTag } from "next/cache";
import { CATALOG_CACHE_TAG } from "@/lib/api/cache-tags";
import { categoryTree, featuredCategories } from "@/data/categories";
import { categoryContent } from "@/data/categoryContent";
import { devFeaturedTiles, devStoreMenuTree } from "@/lib/api/admin-dev-catalog";
import { apiBase, usesDevMock } from "@/lib/api/config";
import { flashSaleEndsAt, products, sectionProductIds } from "@/data/products";
import {
  findCategoryTrail,
  findCategoryTrailByPath,
  flattenCategories,
  stockLabels,
} from "@/lib/catalog";
import { facetLabel, facetValue, isFacetKey, listingQueryToSearch } from "@/lib/listing";
import type { Category, FeaturedCategory } from "@/types/category";
import type { Facet, ListingQuery, ProductListing } from "@/types/listing";
import type { FlashSale, Product, ProductSection, SearchSuggestions } from "@/types/product";
import { SEARCH_SUGGESTION_LIMIT } from "@/lib/site";

/*
 * Catalogue data access. Every page and layout reads data through these
 * functions only. With feature "catalog" on (src/lib/api/config.ts) they read
 * the Laravel catalogue API (docs/backend-prompts.md B2); otherwise the mock
 * data in src/data. `"use cache"` keeps pages prerenderable with Cache
 * Components; Laravel clears the cache through /api/revalidate when the
 * catalogue changes.
 */

/** GET `/api${path}` from Laravel; null on 404. */
async function catalogGet<T>(base: string, path: string): Promise<T | null> {
  const response = await fetch(`${base}/api${path}`, { headers: { Accept: "application/json" } });
  if (response.status === 404) {
    return null;
  }
  if (!response.ok) {
    throw new Error(`Catalog API GET ${path} failed with status ${response.status}`);
  }
  return (await response.json()) as T;
}

/** `data` of a Laravel `{ data }` response; an empty list on 404. */
async function catalogList<T>(base: string, path: string): Promise<T[]> {
  return (await catalogGet<{ data: T[] }>(base, path))?.data ?? [];
}

function laravelListing(base: string, slug: string, search: string): Promise<ProductListing | null> {
  return catalogGet<ProductListing>(base, `/categories/${encodeURIComponent(slug)}/products${search}`);
}

export async function getCategoryTree(): Promise<Category[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(CATALOG_CACHE_TAG);
  const base = apiBase("catalog");
  if (base) {
    return catalogList<Category>(base, "/categories");
  }
  // Development: follow the admin's category order, names and hidden flags at once.
  if (usesDevMock("admin")) {
    return devStoreMenuTree(new Set(flattenCategories(categoryTree).map((c) => c.path)));
  }
  return categoryTree;
}

export async function getFeaturedCategories(): Promise<FeaturedCategory[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(CATALOG_CACHE_TAG);
  const base = apiBase("catalog");
  if (base) {
    return catalogList<FeaturedCategory>(base, "/categories/featured");
  }
  // Development: follow the admin's Home page tiles (order, icons, names) so changes show at once.
  // Only tiles whose page exists in the store's sample tree are kept, so every link works.
  if (usesDevMock("admin")) {
    return devFeaturedTiles().filter((tile) => findCategoryTrailByPath(categoryTree, tile.path.split("/")));
  }
  return featuredCategories.flatMap((featured) => {
    const trail = findCategoryTrail(categoryTree, featured.slug);
    return trail ? [{ ...featured, path: trail[trail.length - 1].path }] : [];
  });
}

type CategoryWithTrail = { category: Category; trail: Category[] };

function withContent(trail: Category[]): CategoryWithTrail {
  const leaf = trail[trail.length - 1];
  return { category: { ...leaf, ...categoryContent[leaf.slug] }, trail };
}

export async function getCategoryWithTrail(slug: string): Promise<CategoryWithTrail | null> {
  "use cache";
  cacheLife("hours");
  cacheTag(CATALOG_CACHE_TAG);
  if (apiBase("catalog")) {
    const trail = findCategoryTrail(await getCategoryTree(), slug);
    const resolved = trail ? await resolvePath(trail[trail.length - 1].path.split("/")) : null;
    return resolved?.type === "category" ? { category: resolved.category, trail: resolved.trail } : null;
  }
  const trail = findCategoryTrail(categoryTree, slug);
  return trail ? withContent(trail) : null;
}

/** Root paths owned by fixed routes (app/search, …); products cannot use them. */
const RESERVED_ROOT_SLUGS = ["search", "api", "login", "register", "forgot-password", "account", "pc-builder", "user", "cart", "checkout", "admin"];

export type ResolvedPath =
  | ({ type: "category" } & CategoryWithTrail)
  | { type: "product"; product: Product };

/**
 * Resolves a root-level storefront URL. A full category path wins; a single
 * segment that is not a top-level category is looked up as a product slug.
 * Laravel equivalent: GET /api/resolve?path=monitor/gaming-monitor
 */
export async function resolvePath(segments: string[]): Promise<ResolvedPath | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag(CATALOG_CACHE_TAG);
  const base = apiBase("catalog");
  if (base) {
    const resolved = await catalogGet<ResolvedPath>(base, `/resolve?path=${encodeURIComponent(segments.join("/"))}`);
    if (resolved?.type === "category") {
      return { type: "category", category: resolved.category, trail: resolved.trail };
    }
    return resolved?.type === "product" ? { type: "product", product: resolved.product } : null;
  }
  const trail = findCategoryTrailByPath(categoryTree, segments);
  if (trail) {
    return { type: "category", ...withContent(trail) };
  }
  if (segments.length === 1) {
    const product = products.find((item) => item.slug === segments[0]);
    if (product) {
      return { type: "product", product };
    }
  }
  return null;
}

/** Every category path and product slug, as URL segments, for prerendering. */
export async function getAllStorefrontPaths(): Promise<string[][]> {
  "use cache";
  cacheLife("hours");
  cacheTag(CATALOG_CACHE_TAG);
  const base = apiBase("catalog");
  if (base) {
    return (await catalogList<string>(base, "/storefront-paths")).map((path) => path.split("/"));
  }
  const reserved = new Set([...RESERVED_ROOT_SLUGS, ...categoryTree.map((c) => c.slug)]);
  const clash = products.find((product) => reserved.has(product.slug));
  if (clash) {
    throw new Error(
      `Product slug "${clash.slug}" clashes with a top-level category or fixed route; its URL would be unreachable.`,
    );
  }
  return [
    ...flattenCategories(categoryTree).map((category) => category.path.split("/")),
    ...products.map((product) => [product.slug]),
  ];
}

export async function getSectionProducts(section: ProductSection): Promise<Product[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(CATALOG_CACHE_TAG);
  const base = apiBase("catalog");
  if (base) {
    return catalogList<Product>(base, `/products/sections/${section}`);
  }
  return sectionProductIds[section]
    .map((id) => products.find((product) => product.id === id))
    .filter((product): product is Product => Boolean(product));
}

export async function getFlashSale(): Promise<FlashSale> {
  "use cache";
  cacheLife("minutes");
  cacheTag(CATALOG_CACHE_TAG);
  const base = apiBase("catalog");
  if (base) {
    const sale = await catalogGet<FlashSale>(base, "/flash-sale");
    return sale ?? { endsAt: flashSaleEndsAt, products: [] };
  }
  return { endsAt: flashSaleEndsAt, products: await getSectionProducts("flash") };
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag(CATALOG_CACHE_TAG);
  const base = apiBase("catalog");
  if (base) {
    return (await catalogGet<{ data: Product }>(base, `/products/${encodeURIComponent(slug)}`))?.data ?? null;
  }
  return products.find((product) => product.slug === slug) ?? null;
}

function productsInCategory(slug: string): Product[] {
  const trail = findCategoryTrail(categoryTree, slug);
  if (!trail) {
    return [];
  }
  const slugs = new Set(flattenCategories([trail[trail.length - 1]]).map((c) => c.slug));
  return products.filter((product) => slugs.has(product.categorySlug));
}

/** Products in the category or any of its descendants. */
export async function getProductsByCategory(slug: string): Promise<Product[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(CATALOG_CACHE_TAG);
  const base = apiBase("catalog");
  if (base) {
    // Every page of the listing (60 is the largest page size).
    const all: Product[] = [];
    for (let page = 1; ; page++) {
      const listing = await laravelListing(base, slug, `?per_page=60&page=${page}`);
      all.push(...(listing?.products ?? []));
      if (!listing || page >= listing.pageCount) {
        return all;
      }
    }
  }
  return productsInCategory(slug);
}

/** Category-wide numbers for the intro text (independent of filters). */
export async function getCategoryStats(
  slug: string,
): Promise<{ count: number; minPrice: number; maxPrice: number }> {
  "use cache";
  cacheLife("minutes");
  cacheTag(CATALOG_CACHE_TAG);
  const base = apiBase("catalog");
  if (base) {
    const listing = await laravelListing(base, slug, "");
    return {
      count: listing?.total ?? 0,
      minPrice: listing?.priceBounds.min ?? 0,
      maxPrice: listing?.priceBounds.max ?? 0,
    };
  }
  const items = productsInCategory(slug);
  const prices = items.map((p) => p.price);
  return {
    count: items.length,
    minPrice: prices.length ? Math.min(...prices) : 0,
    maxPrice: prices.length ? Math.max(...prices) : 0,
  };
}

/** Facet value(s) of a product for a facet key. */
function productFacetLabel(product: Product, key: string): string | undefined {
  if (key === "availability") return stockLabels[product.stockStatus];
  if (key === "brand") return product.brand;
  return product.attributes?.[key];
}

function matchesFacet(product: Product, key: string, selected: string[]): boolean {
  if (key === "availability") {
    return selected.includes(facetValue(stockLabels[product.stockStatus]));
  }
  const label = productFacetLabel(product, key);
  return label !== undefined && selected.includes(facetValue(label));
}

/**
 * Filtered, sorted, paginated category listing with facets.
 * Laravel equivalent: GET /api/categories/{slug}/products?{listingQueryToSearch(query)}
 */
export async function getCategoryListing(
  slug: string,
  query: ListingQuery,
): Promise<ProductListing> {
  "use cache";
  cacheLife("minutes");
  cacheTag(CATALOG_CACHE_TAG);
  const base = apiBase("catalog");
  if (base) {
    return (await laravelListing(base, slug, listingQueryToSearch(query))) ?? listProducts([], query);
  }
  return listProducts(productsInCategory(slug), query);
}

/**
 * Facets, filtering, sorting and pagination over `base` (mock of what the
 * Laravel listing endpoints do server-side).
 */
export function listProducts(base: Product[], query: ListingQuery): ProductListing {
  const prices = base.map((p) => p.price);
  const priceBounds = {
    min: prices.length ? Math.min(...prices) : 0,
    max: prices.length ? Math.max(...prices) : 0,
  };

  // Facets are built from the whole set so options never disappear while filtering.
  const facetKeys = [
    "availability",
    "brand",
    ...Array.from(new Set(base.flatMap((p) => Object.keys(p.attributes ?? {})))).filter(isFacetKey),
  ];
  const facets: Facet[] = facetKeys
    .map((key) => {
      const counts = new Map<string, number>();
      if (key === "availability") {
        Object.values(stockLabels).forEach((label) => counts.set(label, 0));
      }
      for (const product of base) {
        const label = productFacetLabel(product, key);
        if (label) counts.set(label, (counts.get(label) ?? 0) + 1);
      }
      const options = Array.from(counts, ([label, count]) => ({
        value: facetValue(label),
        label,
        count,
      }));
      if (key !== "availability") {
        options.sort((a, b) => a.label.localeCompare(b.label, "en", { numeric: true }));
      }
      return { key, label: facetLabel(key), options };
    })
    .filter((facet) => facet.key === "availability" || facet.options.length > 0);

  const terms = query.q.toLowerCase().split(/\s+/).filter(Boolean);
  const filtered = base.filter((product) => {
    if (terms.length && !terms.every((t) => product.name.toLowerCase().includes(t))) return false;
    if (query.minPrice !== null && product.price < query.minPrice) return false;
    if (query.maxPrice !== null && product.price > query.maxPrice) return false;
    return Object.entries(query.filters).every(
      ([key, selected]) => selected.length === 0 || matchesFacet(product, key, selected),
    );
  });

  const sorted = [...filtered];
  if (query.sort === "price_asc") sorted.sort((a, b) => a.price - b.price);
  if (query.sort === "price_desc") sorted.sort((a, b) => b.price - a.price);
  if (query.sort === "name_asc") sorted.sort((a, b) => a.name.localeCompare(b.name));

  const pageCount = Math.max(1, Math.ceil(sorted.length / query.perPage));
  const page = Math.min(query.page, pageCount);
  const start = (page - 1) * query.perPage;

  return {
    products: sorted.slice(start, start + query.perPage),
    total: sorted.length,
    page,
    perPage: query.perPage,
    pageCount,
    facets,
    priceBounds,
  };
}

/** Products whose name or brand contains every word of `query`. */
function matchProducts(query: string): Product[] {
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (terms.length === 0) {
    return [];
  }
  return products.filter((product) => {
    const haystack = `${product.name} ${product.brand}`.toLowerCase();
    return terms.every((term) => haystack.includes(term));
  });
}

export async function searchProducts(query: string): Promise<Product[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(CATALOG_CACHE_TAG);
  const base = apiBase("catalog");
  if (base) {
    return query.trim() ? catalogList<Product>(base, `/products/search?q=${encodeURIComponent(query.trim())}`) : [];
  }
  return matchProducts(query);
}

/**
 * Live search dropdown: the first `limit` matches (compact rows) and the
 * total number of matches for "Showing 10 out of N products".
 * Laravel equivalent: GET /api/products/suggest?q=…&limit=10 → { total, data }
 */
export async function getSearchSuggestions(
  query: string,
  limit = SEARCH_SUGGESTION_LIMIT,
): Promise<SearchSuggestions> {
  "use cache";
  cacheLife("minutes");
  cacheTag(CATALOG_CACHE_TAG);
  const base = apiBase("catalog");
  if (base) {
    if (!query.trim()) {
      return { query, total: 0, items: [] };
    }
    const found = await catalogGet<{ total: number; data: SearchSuggestions["items"] }>(
      base,
      `/products/suggest?q=${encodeURIComponent(query.trim())}&limit=${limit}`,
    );
    return { query, total: found?.total ?? 0, items: found?.data ?? [] };
  }
  const matches = matchProducts(query);
  return {
    query,
    total: matches.length,
    items: matches
      .slice(0, limit)
      .map(({ id, slug, name, image, price, originalPrice, stockStatus }) => ({
        id,
        slug,
        name,
        image,
        price,
        originalPrice,
        stockStatus,
      })),
  };
}

/**
 * Sidebar list on the product page: same category first, then the rest of its
 * parent category, then the rest of its top-level category, then other products.
 * Laravel equivalent: GET /api/products/{slug}/related?limit=8
 */
export async function getRelatedProducts(product: Product, limit = 8): Promise<Product[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(CATALOG_CACHE_TAG);
  const base = apiBase("catalog");
  if (base) {
    return catalogList<Product>(base, `/products/${encodeURIComponent(product.slug)}/related?limit=${limit}`);
  }
  const others = products.filter((item) => item.id !== product.id);
  const trail = findCategoryTrail(categoryTree, product.categorySlug) ?? [];
  const idsIn = (slug: string | undefined) =>
    new Set(slug ? productsInCategory(slug).map((item) => item.id) : []);
  // A top-level category is its own root and has no parent.
  const inParent = idsIn(trail.length > 1 ? trail[trail.length - 2]?.slug : undefined);
  const inRoot = idsIn(trail[0]?.slug);
  const rank = (item: Product) =>
    item.categorySlug === product.categorySlug ? 0 : inParent.has(item.id) ? 1 : inRoot.has(item.id) ? 2 : 3;
  return [...others].sort((a, b) => rank(a) - rank(b)).slice(0, limit);
}

/** Current year for price headings; cached so prerendering stays deterministic. */
export async function getCatalogYear(): Promise<number> {
  "use cache";
  cacheLife("days");
  cacheTag(CATALOG_CACHE_TAG);
  return new Date().getFullYear();
}
