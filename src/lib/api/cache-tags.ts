/**
 * Tag on every cached catalogue read (categories, products, PC Builder parts).
 * Admin saves call updateTag(CATALOG_CACHE_TAG) so the store shows changes at
 * once; Laravel's revalidation webhook (B10) will use the same tag.
 */
export const CATALOG_CACHE_TAG = "catalog";

/** Tag on the cached checkout options (delivery and payment methods); admin Store Settings saves update it. */
export const CHECKOUT_CACHE_TAG = "checkout";

/** Tag on the cached store details (invoice seller block); admin Store Settings saves update it. */
export const STORE_DETAILS_CACHE_TAG = "store-details";
