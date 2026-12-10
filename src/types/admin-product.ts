import type { ProductFaq, ProductSection, SpecGroup, StockStatus } from "@/types/product";

/*
 * Admin product shapes (Laravel /api/admin/products). Keys are camelCase in
 * responses; request bodies are snake_case (see src/lib/api/admin-products.ts).
 */

export type AdminProductImage = { id: string; url: string };

/** One row of the admin product list. */
export type AdminProductListItem = {
  id: string;
  slug: string;
  name: string;
  brand: string;
  categoryName: string;
  price: number;
  originalPrice: number;
  /** Main image URL, or null when the product has none. */
  image: string | null;
  stockStatus: StockStatus;
  /** Units on hand; null when not tracked. */
  stockQuantity: number | null;
  sku?: string;
  isActive: boolean;
  /** ISO 8601. */
  updatedAt: string;
};

export type AdminProductList = {
  data: AdminProductListItem[];
  meta: { total: number; page: number; perPage: number; pageCount: number };
};

/** Everything the edit form shows (GET /api/admin/products/{id}). */
export type AdminProduct = {
  id: string;
  slug: string;
  name: string;
  brandId: string;
  categoryId: string;
  price: number;
  originalPrice: number;
  stockStatus: StockStatus;
  stockQuantity: number | null;
  code?: string;
  sku?: string;
  model?: string;
  warranty?: string;
  promoLabel?: string;
  /** Published on the store (Laravel `is_active`). */
  isActive: boolean;
  /** Home page sections the product appears in. */
  sections: ProductSection[];
  highlights: string[];
  /** Filter attributes, e.g. { processor: "Intel Core i5" }. */
  attributes: Record<string, string>;
  specifications: SpecGroup[];
  /** Rich text HTML ("" when empty). */
  description: string;
  faqs: ProductFaq[];
  /** Rich text HTML for the "Price in Bangladesh" block, with placeholders; "" = store default. */
  seoContent: string;
  /** Plain text with placeholders; "" = store default (product name / generated text). */
  metaTitle: string;
  metaDescription: string;
  /** In display order; the first is the main image. */
  images: AdminProductImage[];
  createdAt: string;
  updatedAt: string;
};

/** Brand choice in the product form. */
export type AdminBrandOption = { id: string; name: string };

/**
 * Category choice in the product form; `label` shows the trail, e.g. "Components › SSD",
 * and `path` is the slug path ("components/ssd") used to pick a spec template.
 */
export type AdminCategoryOption = { id: string; slug: string; name: string; label: string; path: string };

/** Specification starter for a kind of product; matches a category and its sub-categories. */
export type SpecTemplate = {
  id: string;
  name: string;
  categorySlugs: string[];
  groups: { title: string; labels: string[] }[];
};

export type AdminProductQuery = {
  q?: string;
  category?: string;
  brand?: string;
  stock?: string;
  /** "published" | "draft". */
  status?: string;
  /** name | price | updated, "-" prefix for descending. */
  sort?: string;
  page: number;
  perPage: number;
};

export type ProductFormState = {
  /** Field errors keyed by request key (name, price, specifications, …). */
  errors?: Record<string, string>;
  /** Form-level error. */
  message?: string;
  /** Set after a successful save. */
  savedId?: string;
  savedAt?: number;
};

export type BulkProductAction =
  | { action: "delete"; ids: string[] }
  | { action: "publish" | "unpublish"; ids: string[] }
  | { action: "stock"; ids: string[]; stockStatus: StockStatus };
