import type { ListingQuery, SortKey } from "@/types/listing";

export const PER_PAGE_OPTIONS = [20, 40, 60] as const;
export const DEFAULT_PER_PAGE = 20;

export const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: "default", label: "Default" },
  { value: "price_asc", label: "Price: Low to High" },
  { value: "price_desc", label: "Price: High to Low" },
  { value: "name_asc", label: "Name: A to Z" },
];

/** Facet labels for product attribute keys (the API will send these). */
export const FACET_LABELS: Record<string, string> = {
  availability: "Availability",
  brand: "Brands",
  processor: "Processor Model",
  graphics: "Graphics Chipset",
  memory: "Memory Size",
  storage: "SSD Size",
  cores: "Number of Cores",
  threads: "Number of Threads",
  socket: "Socket",
  chipset: "Chipset",
  memory_type: "Memory Type",
  memory_support: "Memory Support",
};

const RESERVED = new Set(["q", "sort", "page", "per_page", "min_price", "max_price"]);
const KEY_PATTERN = /^[a-z][a-z0-9_]{0,30}$/;
const VALUE_PATTERN = /^[a-z0-9-]{1,60}$/;
const SORT_KEYS = new Set<SortKey>(SORT_OPTIONS.map((o) => o.value));

/** Attribute keys that can be used as URL filters (others are not offered as facets). */
export function isFacetKey(key: string): boolean {
  return !RESERVED.has(key) && KEY_PATTERN.test(key);
}

/** "memory_type" → "Memory Type" when the API sends no label. */
export function facetLabel(key: string): string {
  return FACET_LABELS[key] ?? key.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

/** URL-safe facet value: "Intel Core i5" → "intel-core-i5". */
export function facetValue(label: string): string {
  return label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export const emptyListingQuery: ListingQuery = {
  q: "",
  sort: "default",
  page: 1,
  perPage: DEFAULT_PER_PAGE,
  minPrice: null,
  maxPrice: null,
  filters: {},
};

type RawParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function toNonNegativeInt(value: string | undefined): number | null {
  if (!value || !/^\d{1,9}$/.test(value)) {
    return null;
  }
  return Number(value);
}

/** Parse and validate URL search params; unknown or malformed values are dropped. */
export function parseListingQuery(params: RawParams): ListingQuery {
  const sort = first(params.sort) as SortKey | undefined;
  const perPage = toNonNegativeInt(first(params.per_page));
  const page = toNonNegativeInt(first(params.page));
  let minPrice = toNonNegativeInt(first(params.min_price));
  let maxPrice = toNonNegativeInt(first(params.max_price));
  if (minPrice !== null && maxPrice !== null && minPrice > maxPrice) {
    [minPrice, maxPrice] = [maxPrice, minPrice];
  }

  const filters: Record<string, string[]> = {};
  for (const [key, raw] of Object.entries(params)) {
    if (RESERVED.has(key) || !KEY_PATTERN.test(key)) {
      continue;
    }
    const values = (first(raw) ?? "")
      .split(",")
      .map((v) => v.trim())
      .filter((v) => VALUE_PATTERN.test(v))
      .slice(0, 30);
    if (values.length > 0) {
      filters[key] = Array.from(new Set(values)).sort();
    }
  }

  return {
    q: (first(params.q) ?? "").trim().slice(0, 100),
    sort: sort && SORT_KEYS.has(sort) ? sort : "default",
    page: page && page > 0 ? page : 1,
    perPage: PER_PAGE_OPTIONS.includes(perPage as (typeof PER_PAGE_OPTIONS)[number])
      ? (perPage as number)
      : DEFAULT_PER_PAGE,
    minPrice,
    maxPrice,
    filters,
  };
}

/**
 * Serialise to "?a=b&…" (empty string when nothing is set). Stable key order.
 * `fixed` params (context that is not a filter, e.g. the PC Builder's chosen
 * parts) come first and are kept on every listing URL.
 */
export function listingQueryToSearch(query: ListingQuery, fixed: Record<string, string> = {}): string {
  const params = new URLSearchParams(fixed);
  if (query.q) params.set("q", query.q);
  for (const key of Object.keys(query.filters).sort()) {
    const values = query.filters[key];
    if (values.length > 0) params.set(key, [...values].sort().join(","));
  }
  if (query.minPrice !== null) params.set("min_price", String(query.minPrice));
  if (query.maxPrice !== null) params.set("max_price", String(query.maxPrice));
  if (query.sort !== "default") params.set("sort", query.sort);
  if (query.perPage !== DEFAULT_PER_PAGE) params.set("per_page", String(query.perPage));
  if (query.page > 1) params.set("page", String(query.page));
  const search = params.toString().replace(/%2C/g, ",");
  return search ? `?${search}` : "";
}

export function hasActiveFilters(query: ListingQuery): boolean {
  return (
    query.q !== "" ||
    query.minPrice !== null ||
    query.maxPrice !== null ||
    Object.values(query.filters).some((values) => values.length > 0)
  );
}

/** Same query with filters, search and price cleared (keeps sort & page size). */
export function clearFilters(query: ListingQuery): ListingQuery {
  return { ...query, q: "", minPrice: null, maxPrice: null, filters: {}, page: 1 };
}
