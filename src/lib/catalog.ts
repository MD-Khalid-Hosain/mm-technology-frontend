import type { Category } from "@/types/category";
import type { Product } from "@/types/product";

/*
 * Storefront URLs live at the domain root:
 *   category → /monitor/gaming-monitor   (full parent path)
 *   product  → /msi-pro-mp243x           (single segment)
 * Both are resolved by app/[...slug]. Product slugs must therefore not
 * clash with top-level category slugs or fixed routes such as /search.
 */
export const productHref = (slug: string) => `/${slug}`;
export const categoryHref = (category: Pick<Category, "path">) => `/${category.path}`;

/** Discount derived from prices so it can never drift from them. */
export function getDiscount(product: Pick<Product, "price" | "originalPrice">) {
  const amount = Math.max(0, product.originalPrice - product.price);
  const percent =
    product.originalPrice > 0 ? Math.round((amount / product.originalPrice) * 100) : 0;
  return { amount, percent };
}

export function flattenCategories(tree: Category[]): Category[] {
  return tree.flatMap((category) => [
    category,
    ...flattenCategories(category.children ?? []),
  ]);
}

/** Path from the root to the category with `slug` (inclusive), or null. */
export function findCategoryTrail(tree: Category[], slug: string): Category[] | null {
  for (const category of tree) {
    if (category.slug === slug) {
      return [category];
    }
    const rest = findCategoryTrail(category.children ?? [], slug);
    if (rest) {
      return [category, ...rest];
    }
  }
  return null;
}

export const stockLabels = {
  in_stock: "In Stock",
  out_of_stock: "Out of Stock",
  pre_order: "Pre-Order",
  upcoming: "Up Coming",
} as const;

/** Category trail matching URL segments exactly (each a child of the previous), or null. */
export function findCategoryTrailByPath(tree: Category[], segments: string[]): Category[] | null {
  const trail: Category[] = [];
  let level = tree;
  for (const segment of segments) {
    const match = level.find((category) => category.slug === segment);
    if (!match) {
      return null;
    }
    trail.push(match);
    level = match.children ?? [];
  }
  return trail.length > 0 ? trail : null;
}
