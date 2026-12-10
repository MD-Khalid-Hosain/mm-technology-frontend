import { formatBdt } from "@/lib/format";
import type { StockStatus } from "@/types/product";

/*
 * Product SEO text: the "Price in Bangladesh" block under the details (rich
 * text) and the meta title / description (plain text). Admins can use
 * placeholders that the store fills in when the page is shown, so price,
 * stock and year never go stale:
 *   {name} {brand} {price} {regular_price} {warranty} {stock} {year}
 * Shared by the admin form ("Insert default text") and the product page.
 */

export const SEO_PLACEHOLDERS = ["{name}", "{brand}", "{price}", "{regular_price}", "{warranty}", "{stock}", "{year}"] as const;

export const STOCK_PHRASE: Record<StockStatus, string> = {
  in_stock: "in stock",
  out_of_stock: "out of stock",
  pre_order: "available for pre-order",
  upcoming: "coming soon",
};

export type SeoValues = {
  name: string;
  brand: string;
  price: number;
  originalPrice: number;
  warranty?: string;
  stockStatus: StockStatus;
  year: number;
};

export function escapeHtml(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function placeholderValues(values: SeoValues): Record<string, string> {
  return {
    "{name}": values.name,
    "{brand}": values.brand,
    "{price}": formatBdt(values.price),
    "{regular_price}": formatBdt(Math.max(values.originalPrice, values.price)),
    "{warranty}": values.warranty ?? "",
    "{stock}": STOCK_PHRASE[values.stockStatus],
    "{year}": String(values.year),
  };
}

const PLACEHOLDER_PATTERN = /\{(name|brand|price|regular_price|warranty|stock|year)\}/g;

/** Plain text (meta title / description) with the placeholders filled in. */
export function fillSeoText(text: string, values: SeoValues): string {
  const map = placeholderValues(values);
  return text
    .replace(PLACEHOLDER_PATTERN, (token, _name, offset: number, whole: string) => {
      const value = map[token];
      // "{stock}." at the start of a sentence → "In stock."
      const startsSentence = /(^|[.!?]\s+)$/.test(whole.slice(0, offset));
      return startsSentence ? value.charAt(0).toUpperCase() + value.slice(1) : value;
    })
    .replace(/\s+/g, " ")
    .trim();
}

/** Recommended lengths for search results (characters). */
export const META_TITLE_IDEAL = 60;
export const META_DESCRIPTION_IDEAL = 160;
/** Appended to every page title by the root layout's title template. */
export const TITLE_SUFFIX = " | MM Technology";

/** Shortens to `max` characters at a word boundary, adding "…". */
export function clip(text: string, max: number): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), max - 20)).replace(/[\s,.;:–-]+$/, "")}…`;
}

/** Description used when the admin leaves the meta description empty. */
export function defaultMetaDescription(values: SeoValues & { highlights?: string[] }): string {
  const lead = `Buy ${values.name} at ${formatBdt(values.price)} from MM Technology in Bangladesh.`;
  const stock = values.stockStatus === "in_stock" ? "In stock" : `Currently ${STOCK_PHRASE[values.stockStatus]}`;
  const tail = `${stock}${values.warranty ? ` with ${values.warranty} warranty` : ""}.`;
  // As many key features as fit; price, stock and warranty are never cut off.
  const highlights = values.highlights ?? [];
  for (let count = Math.min(2, highlights.length); count >= 0; count--) {
    const features = highlights.slice(0, count).join(", ");
    const text = [lead, features && `${features}.`, tail].filter(Boolean).join(" ");
    if (text.length <= META_DESCRIPTION_IDEAL) return text;
  }
  return clip(`${lead} ${tail}`, META_DESCRIPTION_IDEAL);
}

/** Replaces the placeholders in already-cleaned HTML with escaped values. */
export function fillSeoPlaceholders(html: string, values: SeoValues): string {
  const map = placeholderValues(values);
  return html.replace(PLACEHOLDER_PATTERN, (token) => escapeHtml(map[token]));
}

/**
 * Starting text for the admin editor, written with placeholders. `categoryPath`
 * links "Browse more …" to the category page.
 */
export function defaultSeoHtml(input: {
  hasDiscount: boolean;
  hasWarranty: boolean;
  category?: { name: string; path: string };
}): string {
  const parts = [
    "The latest price of the {name} in Bangladesh is {price}",
    input.hasDiscount ? ", down from the regular price of {regular_price}" : "",
    ". It is made by {brand}",
    input.hasWarranty ? " and comes with {warranty} warranty" : "",
    ". It is currently {stock} at MM Technology. You can order online or visit our store; prices may change, so check this page for the latest update.",
    input.category
      ? ` Browse more <a href="/${escapeHtml(input.category.path)}">${escapeHtml(input.category.name)}</a> at MM Technology.`
      : "",
  ];
  return `<h2>What is the {name} Price in Bangladesh {year}?</h2><p>${parts.join("")}</p>`;
}
