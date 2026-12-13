import type { Product } from "@/types/product";

/** What the product card's Quick Overview shows; only these fields are sent to the browser. */
export type QuickViewProduct = Pick<
  Product,
  | "id"
  | "slug"
  | "name"
  | "brand"
  | "image"
  | "gallery"
  | "price"
  | "originalPrice"
  | "stockStatus"
  | "highlights"
  | "warranty"
  | "code"
  | "model"
  | "promoLabel"
>;

export function toQuickViewProduct(product: Product): QuickViewProduct {
  const { id, slug, name, brand, image, gallery, price, originalPrice, stockStatus, highlights, warranty, code, model, promoLabel } =
    product;
  return { id, slug, name, brand, image, gallery, price, originalPrice, stockStatus, highlights, warranty, code, model, promoLabel };
}
