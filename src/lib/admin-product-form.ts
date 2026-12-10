import {
  ATTRIBUTE_KEY_PATTERN,
  MAX_DESCRIPTION_HTML,
  MAX_IMAGE_MB,
  MAX_META_DESCRIPTION,
  MAX_META_TITLE,
  MAX_PRODUCT_IMAGES,
  MAX_SEO_HTML,
  PRODUCT_SECTIONS,
  SLUG_PATTERN,
  slugify,
} from "@/lib/admin-product-fields";
import type { AdminProductPayload } from "@/lib/api/admin-products";
import { isRichTextEmpty, sanitizeRichText } from "@/lib/rich-text";
import type { ProductFaq, ProductSection, SpecGroup, StockStatus } from "@/types/product";

/*
 * Reads and checks the admin product form (server side). Field names are the
 * Laravel request keys; Laravel repeats these checks and adds the ones that
 * need the database (unique slug and SKU).
 */

const STOCK_STATUSES: StockStatus[] = ["in_stock", "out_of_stock", "pre_order", "upcoming"];

type ParseResult =
  | { ok: true; payload: AdminProductPayload; newImages: File[] }
  | { ok: false; errors: Record<string, string> };

const text = (form: FormData, key: string) => String(form.get(key) ?? "").trim();

function json<T>(form: FormData, key: string, fallback: T): T {
  try {
    const raw = form.get(key);
    return typeof raw === "string" && raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

const isText = (value: unknown): value is string => typeof value === "string";

/** Whole Taka: digits only (commas allowed), at most 10 million. */
function money(raw: string): number | null {
  const clean = raw.replace(/,/g, "");
  if (!/^\d{1,8}$/.test(clean)) {
    return null;
  }
  return Number(clean);
}

export function parseProductForm(form: FormData): ParseResult {
  const errors: Record<string, string> = {};

  const name = text(form, "name");
  if (!name) errors.name = "Enter the product name.";
  else if (name.length > 200) errors.name = "Keep the name under 200 characters.";

  const slug = text(form, "slug") || slugify(name);
  if (!slug) {
    // With no name the name error is enough.
    if (name) errors.slug = "Enter the product URL.";
  } else if (!SLUG_PATTERN.test(slug)) {
    errors.slug = "Use lowercase letters, numbers and single hyphens only.";
  }

  const brandId = text(form, "brand_id");
  if (!brandId) errors.brand_id = "Choose a brand.";
  const categoryId = text(form, "category_id");
  if (!categoryId) errors.category_id = "Choose a category.";

  const price = money(text(form, "price"));
  if (price === null || price < 1) errors.price = "Enter the selling price in whole Taka.";
  const originalRaw = text(form, "original_price");
  const originalPrice = originalRaw ? money(originalRaw) : price;
  if (originalRaw && originalPrice === null) errors.original_price = "Enter the regular price in whole Taka.";
  else if (price !== null && originalPrice !== null && originalPrice < price) errors.original_price = "The regular price cannot be lower than the selling price.";

  const stockStatus = text(form, "stock_status") as StockStatus;
  if (!STOCK_STATUSES.includes(stockStatus)) errors.stock_status = "Choose a stock status.";
  const quantityRaw = text(form, "stock_quantity");
  let stockQuantity: number | null = null;
  if (quantityRaw) {
    if (!/^\d{1,6}$/.test(quantityRaw)) errors.stock_quantity = "Enter a whole number, or leave empty if not tracked.";
    else stockQuantity = Number(quantityRaw);
  }

  const optional = (key: string, max: number, label: string) => {
    const value = text(form, key);
    if (value.length > max) errors[key] = `Keep the ${label} under ${max} characters.`;
    return value;
  };
  const code = optional("code", 40, "product code");
  const sku = optional("sku", 60, "SKU");
  const model = optional("model", 120, "model");
  const warranty = optional("warranty", 60, "warranty");
  const promoLabel = optional("promo_label", 80, "promo label");

  const isActive = form.get("is_active") === "on" || form.get("is_active") === "1";
  const sections = form
    .getAll("sections")
    .filter(isText)
    .filter((value): value is ProductSection => PRODUCT_SECTIONS.some((s) => s.value === value));

  // Key features: one per line in the form, sent as an array.
  const highlights = json<unknown[]>(form, "highlights", []).filter(isText).map((h) => h.trim()).filter(Boolean);
  if (highlights.length > 12) errors.highlights = "Use at most 12 key features.";
  else if (highlights.some((h) => h.length > 200)) errors.highlights = "Keep each key feature under 200 characters.";

  const attributes: Record<string, string> = {};
  for (const row of json<unknown[]>(form, "attributes", [])) {
    const { key, value } = (row ?? {}) as { key?: unknown; value?: unknown };
    const k = isText(key) ? key.trim() : "";
    const v = isText(value) ? value.trim() : "";
    if (!k && !v) continue;
    if (!ATTRIBUTE_KEY_PATTERN.test(k)) errors.attributes ??= `“${k || "(empty)"}” is not a valid filter key: use lowercase letters, numbers and _.`;
    else if (!v) errors.attributes ??= `Enter a value for the “${k}” filter.`;
    else if (v.length > 60) errors.attributes ??= `Keep the “${k}” value under 60 characters.`;
    else if (attributes[k]) errors.attributes ??= `The “${k}” filter is listed twice.`;
    else attributes[k] = v;
  }

  // Rows without a value (e.g. unused template rows) are dropped, then empty groups.
  const specifications: SpecGroup[] = [];
  for (const group of json<unknown[]>(form, "specifications", [])) {
    const { title, rows } = (group ?? {}) as { title?: unknown; rows?: unknown };
    const cleanRows = (Array.isArray(rows) ? rows : [])
      .map((row) => {
        const { label, value } = (row ?? {}) as { label?: unknown; value?: unknown };
        return { label: isText(label) ? label.trim() : "", value: isText(value) ? value.trim() : "" };
      })
      .filter((row) => row.value);
    const cleanTitle = isText(title) ? title.trim() : "";
    if (cleanRows.length === 0) continue;
    if (!cleanTitle) {
      errors.specifications ??= "Every specification group with values needs a title.";
    } else if (cleanRows.some((row) => !row.label)) {
      errors.specifications ??= `In “${cleanTitle}”, a value has no label. Add the label or remove the row.`;
    } else if (cleanRows.some((row) => row.label.length > 80 || row.value.length > 500)) {
      errors.specifications ??= `In “${cleanTitle}”, keep labels under 80 and values under 500 characters.`;
    } else if (specifications.some((g) => g.title.toLowerCase() === cleanTitle.toLowerCase())) {
      errors.specifications ??= `There are two groups called “${cleanTitle}”. Merge them into one.`;
    }
    specifications.push({ title: cleanTitle, rows: cleanRows });
  }

  // Rich text: cleaned to the editor's allowlist; an emptied editor saves as "".
  const richText = (key: string, max: number, label: string) => {
    const raw = String(form.get(key) ?? "");
    if (raw.length > max) {
      errors[key] = `The ${label} is too long. Shorten it or split it up.`;
      return "";
    }
    return isRichTextEmpty(raw) ? "" : sanitizeRichText(raw);
  };
  const description = richText("description", MAX_DESCRIPTION_HTML, "description");
  const seoContent = richText("seo_content", MAX_SEO_HTML, "price & SEO text");

  // Search listing: plain text on one line.
  const metaText = (key: string, max: number, label: string) => {
    const value = text(form, key).replace(/\s+/g, " ");
    if (/[<>]/.test(value)) errors[key] = `The ${label} can't contain < or >.`;
    else if (value.length > max) errors[key] = `Keep the ${label} to ${max} characters or fewer.`;
    return value;
  };
  const metaTitle = metaText("meta_title", MAX_META_TITLE, "meta title");
  const metaDescription = metaText("meta_description", MAX_META_DESCRIPTION, "meta description");

  const faqs: ProductFaq[] = [];
  for (const faq of json<unknown[]>(form, "faqs", [])) {
    const { question, answer } = (faq ?? {}) as { question?: unknown; answer?: unknown };
    const q = isText(question) ? question.trim() : "";
    const a = isText(answer) ? answer.trim() : "";
    if (!q && !a) continue;
    if (!q || !a) errors.faqs ??= "Every FAQ needs both a question and an answer.";
    faqs.push({ question: q, answer: a });
  }

  const newImages = form.getAll("new_images").filter((file): file is File => file instanceof File && file.size > 0);
  type ImageRef = AdminProductPayload["imageOrder"][number];
  const imageOrder = json<unknown[]>(form, "image_order", []).flatMap((entry): ImageRef[] => {
    const e = (entry ?? {}) as { existing?: unknown; new?: unknown };
    if (isText(e.existing)) return [{ existing: e.existing }];
    if (typeof e.new === "number" && Number.isInteger(e.new) && e.new >= 0 && e.new < newImages.length) return [{ new: e.new }];
    return [];
  });
  if (imageOrder.length > MAX_PRODUCT_IMAGES) {
    errors.images = `Use at most ${MAX_PRODUCT_IMAGES} images.`;
  } else if (newImages.some((file) => !["image/jpeg", "image/png", "image/webp"].includes(file.type))) {
    errors.images = "Images must be JPG, PNG or WEBP.";
  } else if (newImages.some((file) => file.size > MAX_IMAGE_MB * 1024 * 1024)) {
    errors.images = `Each image must be ${MAX_IMAGE_MB} MB or smaller.`;
  } else if (isActive && imageOrder.length === 0) {
    errors.images = "Add at least one image before publishing, or save as a draft.";
  }

  if (Object.keys(errors).length > 0 || price === null || originalPrice === null) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    newImages,
    payload: {
      name,
      slug,
      brandId,
      categoryId,
      price,
      originalPrice,
      stockStatus,
      stockQuantity,
      code,
      sku,
      model,
      warranty,
      promoLabel,
      isActive,
      sections,
      highlights,
      attributes,
      specifications,
      description,
      faqs,
      seoContent,
      metaTitle,
      metaDescription,
      imageOrder,
    },
  };
}
