import { formatBdt } from "@/lib/format";
import { clip, escapeHtml, META_DESCRIPTION_IDEAL } from "@/lib/product-seo";

/*
 * Category SEO text (rich text above and below the product grid) and meta
 * title / description (plain text). Placeholders are filled in when the page is
 * shown, so counts, prices and the year stay current:
 *   {name} {count} {min_price} {max_price} {year}
 */

export const CATEGORY_PLACEHOLDERS = ["{name}", "{count}", "{min_price}", "{max_price}", "{year}"] as const;

export type CategorySeoValues = {
  name: string;
  count: number;
  minPrice: number;
  maxPrice: number;
  year: number;
};

const PATTERN = /\{(name|count|min_price|max_price|year)\}/g;

function valuesMap(values: CategorySeoValues): Record<string, string> {
  return {
    "{name}": values.name,
    "{count}": String(values.count),
    "{min_price}": formatBdt(values.minPrice),
    "{max_price}": formatBdt(values.maxPrice),
    "{year}": String(values.year),
  };
}

/** Plain text (meta title / description) with the placeholders filled in. */
export function fillCategoryText(text: string, values: CategorySeoValues): string {
  const map = valuesMap(values);
  return text.replace(PATTERN, (token) => map[token]).replace(/\s+/g, " ").trim();
}

/** Already-cleaned HTML with the placeholders replaced by escaped values. */
export function fillCategoryHtml(html: string, values: CategorySeoValues): string {
  const map = valuesMap(values);
  return html.replace(PATTERN, (token) => escapeHtml(map[token]));
}

/** Page title when the admin leaves the meta title empty (matches the page heading). */
export const defaultCategoryTitle = (name: string) => `${name} Price in Bangladesh`;

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'", nbsp: " " };

/** Visible text of editor HTML (tags dropped, blocks separated), for meta descriptions. Browser-safe. */
export function htmlToText(html: string): string {
  return html
    .replace(/<\/(p|h[1-6]|li|blockquote)>|<br\s*\/?>/gi, " ")
    .replace(/<[^>]*>/g, "")
    .replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (_, name: string) => ENTITIES[name])
    .replace(/\s+/g, " ")
    .trim();
}

/** Line under the title when the top text is empty. */
export function defaultCategoryIntro(values: CategorySeoValues): string {
  return values.count > 0
    ? `Shop ${values.name} at MM Technology with prices from ${formatBdt(values.minPrice)} to ${formatBdt(values.maxPrice)}. Every product is genuine and comes with official warranty and after-sales support.`
    : `Explore ${values.name} at MM Technology. Genuine products with official warranty and after-sales support.`;
}

/** Description when the meta description is empty: the top text (as plain text), or a generated line. */
export function defaultCategoryDescription(values: CategorySeoValues, introHtml?: string): string {
  const intro = introHtml ? fillCategoryText(htmlToText(introHtml), values) : "";
  if (intro) return clip(intro, META_DESCRIPTION_IDEAL);
  return clip(
    values.count > 0
      ? `Buy ${values.name} in Bangladesh from MM Technology. ${values.count} ${values.count === 1 ? "product" : "products"} from ${formatBdt(values.minPrice)} to ${formatBdt(values.maxPrice)}, all genuine with official warranty.`
      : `Explore ${values.name} at MM Technology in Bangladesh. Genuine products with official warranty and after-sales support.`,
    META_DESCRIPTION_IDEAL,
  );
}
