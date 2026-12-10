/**
 * Tag on every cached catalogue read (categories, products, PC Builder parts).
 * Admin saves call updateTag(CATALOG_CACHE_TAG) so the store shows changes at
 * once; Laravel's revalidation webhook (B10) will use the same tag.
 */
export const CATALOG_CACHE_TAG = "catalog";
