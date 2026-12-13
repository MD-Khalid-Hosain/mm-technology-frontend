/*
 * Automatic product identifiers. Laravel assigns them when a product is
 * created (docs/backend-prompts.md, B1 and B10); the development mock and the
 * sample data use these same rules.
 *
 *   Product ID: "MMT" + a running number from 1001 (MMT1001, MMT1002, …).
 *               Never reused, never changed, not editable.
 *   SKU:        <CATEGORY>-<BRAND>-<number>, e.g. LAP-ASUS-1001, made when the
 *               SKU is left empty. CATEGORY = first 3 letters/digits of the
 *               top-level category slug, BRAND = first 4 of the brand name,
 *               both upper case; number = the product's running number, so the
 *               generated SKU is unique.
 */

export const PRODUCT_CODE_PREFIX = "MMT";
export const FIRST_PRODUCT_NUMBER = 1001;

export const productCode = (number: number) => `${PRODUCT_CODE_PREFIX}${number}`;

/** The running number in "MMT1042", or null for any other value. */
export function productNumber(code: string | undefined | null): number | null {
  const match = /^MMT(\d+)$/.exec(code ?? "");
  return match ? Number(match[1]) : null;
}

const part = (value: string, length: number) =>
  value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, length) || "X";

export function generateSku({
  topCategorySlug,
  brand,
  number,
}: {
  topCategorySlug: string;
  brand: string;
  number: number;
}): string {
  return `${part(topCategorySlug, 3)}-${part(brand, 4)}-${number}`;
}
