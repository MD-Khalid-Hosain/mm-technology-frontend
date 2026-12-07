import type { Product } from "@/types/product";

export type SortKey = "default" | "price_asc" | "price_desc" | "name_asc";

/**
 * Category listing request. Serialised 1:1 into the URL query string
 * (?brand=msi,asus&min_price=50000&sort=price_asc&page=2) so the same
 * parameters can be forwarded to the Laravel products endpoint.
 */
export type ListingQuery = {
  q: string;
  sort: SortKey;
  page: number;
  perPage: number;
  minPrice: number | null;
  maxPrice: number | null;
  /** Facet key (availability, brand, processor, …) → selected values. */
  filters: Record<string, string[]>;
};

export type FacetOption = { value: string; label: string; count: number };

export type Facet = {
  key: string;
  label: string;
  options: FacetOption[];
};

export type ProductListing = {
  products: Product[];
  total: number;
  page: number;
  perPage: number;
  pageCount: number;
  facets: Facet[];
  /** Min / max price across the whole category (slider bounds). */
  priceBounds: { min: number; max: number };
};
