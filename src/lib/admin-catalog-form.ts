import {
  CATEGORY_ICONS,
  MAX_BRAND_NAME,
  MAX_CATEGORY_INTRO_HTML,
  MAX_CATEGORY_NAME,
  MAX_CATEGORY_SEO_HTML,
  MAX_SLUG,
} from "@/lib/admin-catalog-fields";
import { MAX_META_DESCRIPTION, MAX_META_TITLE, SLUG_PATTERN, slugify } from "@/lib/admin-product-fields";
import type { AdminBrandPayload, AdminCategoryPayload } from "@/lib/api/admin-catalog";
import { isRichTextEmpty, sanitizeRichText } from "@/lib/rich-text";
import type { CategoryIconName } from "@/types/category";

/*
 * Server-side checks for the category and brand forms. Keys are the Laravel
 * request keys; Laravel repeats these and adds the database checks (unique
 * slug, valid parent).
 */

type Parsed<T> = { ok: true; payload: T } | { ok: false; errors: Record<string, string> };

const text = (form: FormData, key: string) => String(form.get(key) ?? "").trim();
const oneLine = (form: FormData, key: string) => text(form, key).replace(/\s+/g, " ");

function checkSlug(errors: Record<string, string>, slug: string, hasName: boolean) {
  if (!slug) {
    if (hasName) errors.slug = "Enter a URL.";
  } else if (slug.length > MAX_SLUG) {
    errors.slug = `Keep the URL to ${MAX_SLUG} characters or fewer.`;
  } else if (!SLUG_PATTERN.test(slug)) {
    errors.slug = "Use lowercase letters, numbers and single hyphens only.";
  }
}

function checkMeta(errors: Record<string, string>, key: string, value: string, max: number, label: string) {
  if (/[<>]/.test(value)) errors[key] = `The ${label} can't contain < or >.`;
  else if (value.length > max) errors[key] = `Keep the ${label} to ${max} characters or fewer.`;
}

export function parseCategoryForm(form: FormData): Parsed<AdminCategoryPayload> {
  const errors: Record<string, string> = {};

  const name = oneLine(form, "name");
  if (!name) errors.name = "Enter the category name.";
  else if (name.length > MAX_CATEGORY_NAME) errors.name = `Keep the name to ${MAX_CATEGORY_NAME} characters or fewer.`;

  const slug = text(form, "slug") || slugify(name);
  checkSlug(errors, slug, Boolean(name));

  const parentId = text(form, "parent_id") || null;

  const rawIntro = String(form.get("description") ?? "");
  let description = "";
  if (rawIntro.length > MAX_CATEGORY_INTRO_HTML) {
    errors.description = "The top text is too long. Shorten it or move some of it to the bottom SEO text.";
  } else description = isRichTextEmpty(rawIntro) ? "" : sanitizeRichText(rawIntro);

  const rawSeo = String(form.get("seo_content") ?? "");
  let seoContent = "";
  if (rawSeo.length > MAX_CATEGORY_SEO_HTML) errors.seo_content = "The bottom SEO text is too long. Shorten it or split it up.";
  else seoContent = isRichTextEmpty(rawSeo) ? "" : sanitizeRichText(rawSeo);

  const metaTitle = oneLine(form, "meta_title");
  checkMeta(errors, "meta_title", metaTitle, MAX_META_TITLE, "meta title");
  const metaDescription = oneLine(form, "meta_description");
  checkMeta(errors, "meta_description", metaDescription, MAX_META_DESCRIPTION, "meta description");

  const isActive = form.get("is_active") === "on" || form.get("is_active") === "1";
  const isFeatured = form.get("is_featured") === "on" || form.get("is_featured") === "1";
  const rawIcon = text(form, "icon");
  const icon = CATEGORY_ICONS.some((option) => option.value === rawIcon) ? (rawIcon as CategoryIconName) : null;
  if (isFeatured && !icon) errors.icon = "Choose an icon for the home page tile.";

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return {
    ok: true,
    payload: { name, slug, parentId, description, seoContent, metaTitle, metaDescription, isActive, isFeatured, icon },
  };
}

export function parseBrandForm(form: FormData): Parsed<AdminBrandPayload> {
  const errors: Record<string, string> = {};
  const name = oneLine(form, "name");
  if (!name) errors.name = "Enter the brand name.";
  else if (name.length > MAX_BRAND_NAME) errors.name = `Keep the name to ${MAX_BRAND_NAME} characters or fewer.`;
  const slug = text(form, "slug") || slugify(name);
  checkSlug(errors, slug, Boolean(name));
  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, payload: { name, slug } };
}
