/** Store contact details shared by the footer, floating widgets and pages. */
export const siteContact = {
  hotlineLabel: "(+88) 09609663284",
  hotlineHref: "tel:09609663284",
  email: "info@mmtechnology.com.bd",
  whatsappHref: "https://wa.me/8801701663680",
  address: "Dhaka, Bangladesh",
} as const;

/** Official MM Technology logo, transparent PNG (use object-contain; do not stretch). Intrinsic 1024×274. */
export const BRAND_LOGO_SRC = "/images/mm-technology-logo-2026.png";
export const BRAND_LOGO_WIDTH = 1024;
export const BRAND_LOGO_HEIGHT = 274;

/*
 * EMI estimate on the product page: lowest monthly amount over the longest
 * tenure, shown only from EMI_MIN_PRICE. Replace with bank plans from the API.
 */
export const EMI_MAX_MONTHS = 36;
export const EMI_MIN_PRICE = 5000;

/** Live search: characters needed before suggestions load, and rows shown. */
export const SEARCH_MIN_LENGTH = 2;
export const SEARCH_SUGGESTION_LIMIT = 10;

/** Cart: most units of one product per order. */
export const CART_MAX_QUANTITY = 10;
/** Value of one reward point at checkout (৳). PLACEHOLDER: Laravel should own this rule. */
export const REWARD_POINT_VALUE = 1;
