import { products as seedProducts, sectionProductIds } from "@/data/products";
import { specTemplates } from "@/data/specTemplates";
import {
  AdminApiError,
  adminBaseUrl,
  adminFetch,
  devOnly,
  readJson,
  readValidation,
  RESERVED_SLUGS,
  slugifyName,
} from "@/lib/api/admin-client";
import { devBrandList, devCatalog, devCategoryTrail, devCategoryTree, devChildren } from "@/lib/api/admin-dev-catalog";
import { FIRST_PRODUCT_NUMBER, generateSku, productCode, productNumber } from "@/lib/product-codes";
import type {
  AdminBrandOption,
  AdminCategoryOption,
  AdminProduct,
  AdminProductList,
  AdminProductListItem,
  AdminProductQuery,
  BulkProductAction,
  SpecTemplate,
} from "@/types/admin-product";
import type { Category } from "@/types/category";
import type { ProductSection } from "@/types/product";

/*
 * Admin products against Laravel (feature "admin", src/lib/api/config.ts).
 * Every request: Accept: application/json, Authorization: Bearer <admin token>.
 *
 *   GET    /api/admin/products?q=&category_id=&brand_id=&stock_status=&status=published|draft
 *                              &sort=name|-name|price|-price|updated|-updated&page=&per_page=
 *          → { data: AdminProductListItem[], meta: { total, page, perPage, pageCount } }
 *            q matches name, SKU or product code; category_id includes sub-categories;
 *            categoryName = parent and category name, e.g. "Headphone › Redragon";
 *            default sort -updated.
 *   GET    /api/admin/products/{id}            → { data: AdminProduct } | 404
 *   POST   /api/admin/products                 multipart (fields below) → 201 { data: AdminProduct } | 422
 *   POST   /api/admin/products/{id}            multipart + _method=PUT  → 200 { data: AdminProduct } | 422 | 404
 *   POST   /api/admin/products/bulk            JSON { action: delete|publish|unpublish|stock, ids: string[],
 *                                              stock_status? } → 200 { updated: number }
 *                                              (publish skips products without images; they are not counted)
 *   GET    /api/admin/brands?all=1             → { data: [{ id, name }] }
 *   GET    /api/admin/categories               → { data: AdminCategoryNode[] } (see admin-catalog.ts)
 *   GET    /api/admin/spec-templates           → { data: SpecTemplate[] }
 *
 * Product multipart fields (snake_case): name, slug, brand_id, category_id, price, original_price,
 * stock_status, stock_quantity (empty = not tracked), sku (empty = generated), model, warranty, promo_label,
 * is_active (1|0), description and seo_content (rich text HTML, may be empty), meta_title and
 * meta_description (plain text, may be empty, placeholders allowed), and JSON strings:
 * sections, highlights, attributes, specifications, faqs, image_order. image_order lists the gallery in display order: [{ "existing": "<image id>" } |
 * { "new": <index in new_images[]> }]; images left out are deleted. new_images[] = uploaded files.
 * 422 errors use those keys; nested keys such as "specifications.0.rows.1.value" are shown on their
 * section (the part before the first dot).
 */

const baseUrl = adminBaseUrl;

export type AdminProductPayload = {
  name: string;
  slug: string;
  brandId: string;
  categoryId: string;
  price: number;
  originalPrice: number;
  stockStatus: AdminProduct["stockStatus"];
  stockQuantity: number | null;
  /** Empty = generated on save (see lib/product-codes.ts). The Product ID is never sent: Laravel assigns it. */
  sku: string;
  model: string;
  warranty: string;
  promoLabel: string;
  isActive: boolean;
  sections: ProductSection[];
  highlights: string[];
  attributes: Record<string, string>;
  specifications: AdminProduct["specifications"];
  description: string;
  faqs: AdminProduct["faqs"];
  seoContent: string;
  metaTitle: string;
  metaDescription: string;
  imageOrder: ({ existing: string } | { new: number })[];
};

export type SaveProductResult =
  | { ok: true; product: AdminProduct }
  | { ok: false; errors: Record<string, string>; message?: string };

/* ---------- Development mock ---------- */

const slugify = slugifyName;

/** Bump when AdminProduct changes shape so a store kept across hot reloads is rebuilt. */
const DEV_STORE_VERSION = 5;
type DevStore = {
  version: number;
  products: Map<string, AdminProduct>;
  nextId: number;
  nextImageId: number;
  /** Next Product ID number (MMT…); never reused, even after a delete. */
  nextNumber: number;
};
const globalStore = globalThis as typeof globalThis & { __mmAdminProducts?: DevStore };

function seed(): DevStore {
  const sectionsOf = (id: string) =>
    (Object.keys(sectionProductIds) as ProductSection[]).filter((section) => sectionProductIds[section].includes(id));
  const base = Date.parse("2026-11-01T10:00:00+06:00");
  const map = new Map<string, AdminProduct>();
  seedProducts.forEach((product, index) => {
    // Spread over the last weeks so "recently updated" ordering looks real.
    const updatedAt = new Date(base + index * 7 * 3600_000).toISOString();
    map.set(product.id, {
      id: product.id,
      slug: product.slug,
      name: product.name,
      brandId: slugify(product.brand),
      categoryId: product.categorySlug,
      price: product.price,
      originalPrice: product.originalPrice,
      stockStatus: product.stockStatus,
      stockQuantity: product.stockStatus === "in_stock" ? 5 + ((index * 7) % 40) : 0,
      code: product.code,
      sku: product.sku,
      model: product.model,
      warranty: product.warranty,
      promoLabel: product.promoLabel,
      isActive: true,
      sections: sectionsOf(product.id),
      highlights: product.highlights ?? [],
      attributes: product.attributes ?? {},
      specifications: product.specifications ?? [],
      description: product.description ?? "",
      faqs: product.faqs ?? [],
      seoContent: product.seoContent ?? "",
      metaTitle: product.metaTitle ?? "",
      metaDescription: product.metaDescription ?? "",
      images: [product.image, ...(product.gallery ?? [])].map((url, i) => ({ id: `${product.id}-img${i}`, url })),
      createdAt: updatedAt,
      updatedAt,
    });
  });
  const numbers = [...map.values()].map((p) => productNumber(p.code) ?? 0);
  return {
    version: DEV_STORE_VERSION,
    products: map,
    nextId: 1000,
    nextImageId: 1,
    nextNumber: Math.max(FIRST_PRODUCT_NUMBER - 1, ...numbers) + 1,
  };
}

function devStore(): DevStore {
  if (globalStore.__mmAdminProducts?.version !== DEV_STORE_VERSION) {
    globalStore.__mmAdminProducts = seed();
  }
  return globalStore.__mmAdminProducts;
}

const devBrands = (): AdminBrandOption[] => devBrandList().map(({ id, name }) => ({ id, name }));

/** True when a product already uses `slug` (top-level category URLs must not clash). */
export const devProductSlugTaken = (slug: string) => [...devStore().products.values()].some((p) => p.slug === slug);

/** Count and price range of published products in the given categories (category page numbers). */
export function devCategoryStats(categoryIds: Set<string>): { count: number; minPrice: number; maxPrice: number } {
  const prices = [...devStore().products.values()]
    .filter((p) => p.isActive && categoryIds.has(p.categoryId))
    .map((p) => p.price);
  return {
    count: prices.length,
    minPrice: prices.length ? Math.min(...prices) : 0,
    maxPrice: prices.length ? Math.max(...prices) : 0,
  };
}

/** Product counts per category (direct) and per brand, for the admin categories and brands lists. */
export function devProductCounts(): { byCategory: Map<string, number>; byBrand: Map<string, number> } {
  const byCategory = new Map<string, number>();
  const byBrand = new Map<string, number>();
  for (const product of devStore().products.values()) {
    byCategory.set(product.categoryId, (byCategory.get(product.categoryId) ?? 0) + 1);
    byBrand.set(product.brandId, (byBrand.get(product.brandId) ?? 0) + 1);
  }
  return { byCategory, byBrand };
}

function categoryOptions(tree: Category[]): AdminCategoryOption[] {
  const out: AdminCategoryOption[] = [];
  const walk = (nodes: Category[], trail: string[]) => {
    for (const node of nodes) {
      const names = [...trail, node.name];
      out.push({ id: node.id, slug: node.slug, name: node.name, label: names.join(" › "), path: node.path });
      if (node.children) {
        walk(node.children, names);
      }
    }
  };
  walk(tree, []);
  return out;
}

function toListItem(product: AdminProduct): AdminProductListItem {
  // Parent and category, so brand sub-categories read "Headphone › Redragon".
  const trail = devCategoryTrail(product.categoryId);
  return {
    id: product.id,
    slug: product.slug,
    name: product.name,
    brand: devBrands().find((b) => b.id === product.brandId)?.name ?? product.brandId,
    categoryName: trail.length ? trail.slice(-2).map((c) => c.name).join(" › ") : product.categoryId,
    price: product.price,
    originalPrice: product.originalPrice,
    image: product.images[0]?.url ?? null,
    stockStatus: product.stockStatus,
    stockQuantity: product.stockQuantity,
    sku: product.sku || undefined,
    isActive: product.isActive,
    updatedAt: product.updatedAt,
  };
}

function devList(query: AdminProductQuery): AdminProductList {
  const words = (query.q ?? "").toLowerCase().split(/\s+/).filter(Boolean);
  let list = [...devStore().products.values()].filter((product) => {
    const haystack = `${product.name} ${product.sku ?? ""} ${product.code ?? ""}`.toLowerCase();
    if (!words.every((word) => haystack.includes(word))) return false;
    if (query.brand && product.brandId !== query.brand) return false;
    if (query.stock && product.stockStatus !== query.stock) return false;
    if (query.status === "published" && !product.isActive) return false;
    if (query.status === "draft" && product.isActive) return false;
    if (query.category) {
      if (!devCategoryTrail(product.categoryId).some((c) => c.id === query.category)) return false;
    }
    return true;
  });

  const sort = query.sort || "-updated";
  const direction = sort.startsWith("-") ? -1 : 1;
  const key = sort.replace(/^-/, "");
  list = list.sort((a, b) => {
    const diff =
      key === "price"
        ? a.price - b.price
        : key === "name"
          ? a.name.localeCompare(b.name)
          : a.updatedAt.localeCompare(b.updatedAt);
    return diff * direction;
  });

  const total = list.length;
  const pageCount = Math.max(1, Math.ceil(total / query.perPage));
  const page = Math.min(Math.max(1, query.page), pageCount);
  const data = list.slice((page - 1) * query.perPage, page * query.perPage).map(toListItem);
  return { data, meta: { total, page, perPage: query.perPage, pageCount } };
}

async function fileToDataUrl(file: File): Promise<string> {
  const bytes = Buffer.from(await file.arrayBuffer());
  return `data:${file.type};base64,${bytes.toString("base64")}`;
}

/** Mirrors the checks Laravel makes that need the database (unique slug, known ids). */
async function devSave(id: string | null, payload: AdminProductPayload, newImages: File[]): Promise<SaveProductResult> {
  const store = devStore();
  const existing = id ? store.products.get(id) : undefined;
  if (id && !existing) {
    return { ok: false, errors: {}, message: "This product no longer exists." };
  }

  const errors: Record<string, string> = {};
  const topLevel = new Set(devChildren(null).map((c) => c.slug));
  if (RESERVED_SLUGS.has(payload.slug) || topLevel.has(payload.slug)) {
    errors.slug = "This URL is reserved for a store page. Choose another.";
  } else if ([...store.products.values()].some((p) => p.slug === payload.slug && p.id !== id)) {
    errors.slug = "Another product already uses this URL.";
  }
  if (payload.sku && [...store.products.values()].some((p) => p.sku === payload.sku && p.id !== id)) {
    errors.sku = "Another product already uses this SKU.";
  }
  if (!devBrands().some((b) => b.id === payload.brandId)) {
    errors.brand_id = "Choose a brand from the list.";
  }
  if (!devCatalog().categories.has(payload.categoryId)) {
    errors.category_id = "Choose a category from the list.";
  }
  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  const uploaded = await Promise.all(
    newImages.map(async (file) => ({ id: `upload-${store.nextImageId++}`, url: await fileToDataUrl(file) })),
  );
  const images = payload.imageOrder.flatMap((entry) => {
    if ("existing" in entry) {
      const image = existing?.images.find((i) => i.id === entry.existing);
      return image ? [image] : [];
    }
    const image = uploaded[entry.new];
    return image ? [image] : [];
  });

  // Product ID: kept on edit, next running number on create. SKU: generated when left empty.
  const number = productNumber(existing?.code) ?? store.nextNumber++;
  const brandName = devBrands().find((b) => b.id === payload.brandId)?.name ?? payload.brandId;
  const topCategorySlug = devCategoryTrail(payload.categoryId)[0]?.slug ?? payload.categoryId;
  const sku = payload.sku || generateSku({ topCategorySlug, brand: brandName, number });
  if (!payload.sku && [...store.products.values()].some((p) => p.sku === sku && p.id !== id)) {
    return { ok: false, errors: { sku: "The generated SKU is already used by another product. Enter a SKU." } };
  }

  const now = new Date().toISOString();
  const product: AdminProduct = {
    id: existing?.id ?? `p${store.nextId++}`,
    slug: payload.slug,
    name: payload.name,
    brandId: payload.brandId,
    categoryId: payload.categoryId,
    price: payload.price,
    originalPrice: payload.originalPrice,
    stockStatus: payload.stockStatus,
    stockQuantity: payload.stockQuantity,
    code: productCode(number),
    sku,
    model: payload.model || undefined,
    warranty: payload.warranty || undefined,
    promoLabel: payload.promoLabel || undefined,
    isActive: payload.isActive,
    sections: payload.sections,
    highlights: payload.highlights,
    attributes: payload.attributes,
    specifications: payload.specifications,
    description: payload.description,
    faqs: payload.faqs,
    seoContent: payload.seoContent,
    metaTitle: payload.metaTitle,
    metaDescription: payload.metaDescription,
    images,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
  store.products.set(product.id, product);
  return { ok: true, product };
}

/* ---------- API ---------- */

export async function listAdminProducts(token: string, query: AdminProductQuery): Promise<AdminProductList> {
  if (baseUrl()) {
    const params = new URLSearchParams();
    const set = (key: string, value: string | number | undefined) => {
      if (value !== undefined && value !== "") params.set(key, String(value));
    };
    set("q", query.q);
    set("category_id", query.category);
    set("brand_id", query.brand);
    set("stock_status", query.stock);
    set("status", query.status);
    set("sort", query.sort);
    set("page", query.page);
    set("per_page", query.perPage);
    return readJson(await adminFetch(token, `/api/admin/products?${params}`), "Admin product list");
  }
  devOnly();
  return devList(query);
}

export async function getAdminProduct(token: string, id: string): Promise<AdminProduct | null> {
  if (baseUrl()) {
    const response = await adminFetch(token, `/api/admin/products/${encodeURIComponent(id)}`);
    if (response.status === 404) {
      return null;
    }
    return (await readJson<{ data: AdminProduct }>(response, "Admin product")).data;
  }
  devOnly();
  return devStore().products.get(id) ?? null;
}

/** Create (id null) or update a product, uploading `newImages` in the order image_order refers to. */
export async function saveAdminProduct(
  token: string,
  id: string | null,
  payload: AdminProductPayload,
  newImages: File[],
): Promise<SaveProductResult> {
  if (baseUrl()) {
    const body = new FormData();
    const fields: Record<string, string> = {
      name: payload.name,
      slug: payload.slug,
      brand_id: payload.brandId,
      category_id: payload.categoryId,
      price: String(payload.price),
      original_price: String(payload.originalPrice),
      stock_status: payload.stockStatus,
      stock_quantity: payload.stockQuantity === null ? "" : String(payload.stockQuantity),
      sku: payload.sku,
      model: payload.model,
      warranty: payload.warranty,
      promo_label: payload.promoLabel,
      is_active: payload.isActive ? "1" : "0",
      sections: JSON.stringify(payload.sections),
      highlights: JSON.stringify(payload.highlights),
      attributes: JSON.stringify(payload.attributes),
      specifications: JSON.stringify(payload.specifications),
      description: payload.description,
      seo_content: payload.seoContent,
      meta_title: payload.metaTitle,
      meta_description: payload.metaDescription,
      faqs: JSON.stringify(payload.faqs),
      image_order: JSON.stringify(payload.imageOrder),
    };
    for (const [key, value] of Object.entries(fields)) {
      body.set(key, value);
    }
    newImages.forEach((file) => body.append("new_images[]", file, file.name));
    if (id) {
      body.set("_method", "PUT");
    }
    const response = await adminFetch(token, id ? `/api/admin/products/${encodeURIComponent(id)}` : "/api/admin/products", {
      method: "POST",
      body,
    });
    if (response.status === 422) {
      const { errors, message } = await readValidation(response);
      return { ok: false, errors, message };
    }
    if (response.status === 404) {
      return { ok: false, errors: {}, message: "This product no longer exists." };
    }
    return { ok: true, product: (await readJson<{ data: AdminProduct }>(response, "Saving the product")).data };
  }
  devOnly();
  return devSave(id, payload, newImages);
}

export async function bulkUpdateAdminProducts(token: string, request: BulkProductAction): Promise<number> {
  if (baseUrl()) {
    const response = await adminFetch(token, "/api/admin/products/bulk", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: request.action,
        ids: request.ids,
        ...(request.action === "stock" ? { stock_status: request.stockStatus } : {}),
      }),
    });
    return (await readJson<{ updated: number }>(response, "Bulk product update")).updated;
  }
  devOnly();
  const store = devStore();
  let updated = 0;
  const now = new Date().toISOString();
  for (const id of request.ids) {
    const product = store.products.get(id);
    if (!product) continue;
    // Like Laravel: a product without images stays a draft and is not counted.
    if (request.action === "publish" && product.images.length === 0) continue;
    updated++;
    if (request.action === "delete") {
      store.products.delete(id);
    } else if (request.action === "stock") {
      store.products.set(id, { ...product, stockStatus: request.stockStatus, updatedAt: now });
    } else {
      store.products.set(id, { ...product, isActive: request.action === "publish", updatedAt: now });
    }
  }
  return updated;
}

/** Brand and category choices for filters and the product form. */
export async function getAdminProductOptions(
  token: string,
): Promise<{ brands: AdminBrandOption[]; categories: AdminCategoryOption[] }> {
  if (baseUrl()) {
    const [brands, categories] = await Promise.all([
      adminFetch(token, "/api/admin/brands?all=1").then((r) => readJson<{ data: AdminBrandOption[] }>(r, "Admin brands")),
      adminFetch(token, "/api/admin/categories").then((r) => readJson<{ data: Category[] }>(r, "Admin categories")),
    ]);
    return { brands: brands.data, categories: categoryOptions(categories.data) };
  }
  devOnly();
  return { brands: devBrands(), categories: categoryOptions(devCategoryTree()) };
}

export async function getSpecTemplates(token: string): Promise<SpecTemplate[]> {
  if (baseUrl()) {
    return (await readJson<{ data: SpecTemplate[] }>(await adminFetch(token, "/api/admin/spec-templates"), "Spec templates")).data;
  }
  devOnly();
  return specTemplates;
}

export { AdminApiError };
