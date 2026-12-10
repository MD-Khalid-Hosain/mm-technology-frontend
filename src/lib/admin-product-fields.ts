import type { ProductSection } from "@/types/product";

/* Product form constants shared by the admin form (browser) and its server-side checks. */

export const PRODUCT_SECTIONS: { value: ProductSection; label: string }[] = [
  { value: "featured", label: "Featured" },
  { value: "latest", label: "Latest" },
  { value: "best-selling", label: "Best Selling" },
  { value: "flash", label: "Flash Sale" },
];

export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const ATTRIBUTE_KEY_PATTERN = /^[a-z][a-z0-9_]{0,30}$/;
export const MAX_PRODUCT_IMAGES = 8;
export const MAX_IMAGE_MB = 2;

/** "ASUS Vivobook 15 (2024)" → "asus-vivobook-15-2024". */
export function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120)
    .replace(/-+$/, "");
}

/** Longest rich text accepted, in characters of HTML. */
export const MAX_DESCRIPTION_HTML = 60_000;
export const MAX_SEO_HTML = 20_000;
/** Hard limits for the search listing (Google shows about 60 / 160). */
export const MAX_META_TITLE = 120;
export const MAX_META_DESCRIPTION = 320;
