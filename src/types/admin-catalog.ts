import type { CategoryIconName } from "@/types/category";

/*
 * Admin categories and brands (A2). Response keys are camelCase; request
 * bodies are snake_case (see src/lib/api/admin-catalog.ts).
 */

/** One node of the admin category tree (hidden categories included). */
export type AdminCategoryNode = {
  id: string;
  parentId: string | null;
  slug: string;
  /** Slugs from the root, e.g. "accessories/headphone"; the store URL is `/${path}`. */
  path: string;
  name: string;
  isActive: boolean;
  /** Shown as a tile in the home page category grid. */
  isFeatured: boolean;
  icon: CategoryIconName | null;
  /** Products assigned directly to this category. */
  productCount: number;
  /** Products in this category and all its sub-categories. */
  totalProductCount: number;
  /** In display order (sort_order). */
  children: AdminCategoryNode[];
};

/** A category in the add / edit form. */
export type AdminCategory = {
  id: string;
  parentId: string | null;
  slug: string;
  path: string;
  name: string;
  /** Top SEO text: rich text HTML under the page title, with placeholders; "" = generated from the price range. */
  description: string;
  /** Bottom SEO text: rich text HTML below the product grid, with placeholders; "" = none. */
  seoContent: string;
  /** Plain text with placeholders; "" = defaults. */
  metaTitle: string;
  metaDescription: string;
  isActive: boolean;
  isFeatured: boolean;
  icon: CategoryIconName | null;
  /** Products assigned directly (blocks deleting). */
  productCount: number;
  childCount: number;
  /** Published products in this category and its sub-categories, as the store page counts them. */
  stats: { count: number; minPrice: number; maxPrice: number };
  updatedAt: string;
};

/** Home page category tile, in display order. */
export type AdminFeaturedCategory = {
  id: string;
  name: string;
  path: string;
  icon: CategoryIconName;
  isActive: boolean;
};

export type AdminBrand = {
  id: string;
  name: string;
  /** Used in filter URLs: ?brand=<slug>. */
  slug: string;
  productCount: number;
  updatedAt: string;
};

export type AdminBrandList = {
  data: AdminBrand[];
  meta: { total: number; page: number; perPage: number; pageCount: number };
};

export type AdminBrandQuery = {
  q?: string;
  /** name | -name | products | -products (default name). */
  sort?: string;
  page: number;
  perPage: number;
};

/** Result of a category or brand form action. */
export type CatalogFormState = {
  /** Field errors keyed by request key (name, slug, parent_id, …). */
  errors?: Record<string, string>;
  message?: string;
  savedId?: string;
  savedAt?: number;
};
