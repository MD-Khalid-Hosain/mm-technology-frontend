import {
  adminBaseUrl,
  adminFetch,
  AdminApiError,
  devOnly,
  jsonBody,
  readJson,
  readValidation,
  RESERVED_SLUGS,
} from "@/lib/api/admin-client";
import {
  devBrandList,
  devCatalog,
  devCategoryPath,
  devCategoryTrail,
  devChildren,
  devDescendantIds,
  devNextId,
  type DevCategory,
} from "@/lib/api/admin-dev-catalog";
import { devCategoryStats, devProductCounts, devProductSlugTaken } from "@/lib/api/admin-products";
import type {
  AdminBrand,
  AdminBrandList,
  AdminBrandQuery,
  AdminCategory,
  AdminCategoryNode,
  AdminFeaturedCategory,
} from "@/types/admin-catalog";
import type { CategoryIconName } from "@/types/category";

/*
 * Admin categories and brands against Laravel (feature "admin").
 * Every request: Accept: application/json, Authorization: Bearer <admin token>.
 *
 *   GET    /api/admin/categories             → { data: AdminCategoryNode[] } whole tree, hidden included,
 *                                              children in sort_order, with product counts
 *   GET    /api/admin/categories/{id}        → { data: AdminCategory } | 404
 *   POST   /api/admin/categories             JSON (fields below) → 201 { data: AdminCategory } | 422
 *   PUT    /api/admin/categories/{id}        JSON → 200 { data: AdminCategory } | 404 | 422
 *   DELETE /api/admin/categories/{id}        → 204 | 404 | 409 { message } (has sub-categories or products)
 *   POST   /api/admin/categories/reorder     JSON { parent_id: string|null, ids: string[] } → 204
 *                                              ids = every child of parent_id in the new order
 *   GET    /api/admin/categories/featured    → { data: AdminFeaturedCategory[] } by featured_order
 *   PUT    /api/admin/categories/featured    JSON { ids: string[] } → 204; the new tile order, categories
 *                                              left out stop being featured
 *   GET    /api/admin/brands?q=&sort=name|-name|products|-products&page=&per_page=
 *          → { data: AdminBrand[], meta: { total, page, perPage, pageCount } }
 *   GET    /api/admin/brands?all=1           → { data: [{ id, name }] } (product form)
 *   POST   /api/admin/brands                 JSON { name, slug } → 201 { data: AdminBrand } | 422
 *   PUT    /api/admin/brands/{id}            JSON { name, slug } → 200 { data: AdminBrand } | 404 | 422
 *   DELETE /api/admin/brands/{id}            → 204 | 404 | 409 { message } (products use it)
 *
 * Category JSON fields (snake_case): name, slug, parent_id (null = top level), description (top SEO
 * text, rich text HTML), seo_content (bottom SEO text, rich text HTML), meta_title, meta_description,
 * is_active, is_featured, icon.
 */

export type AdminCategoryPayload = {
  name: string;
  slug: string;
  parentId: string | null;
  description: string;
  seoContent: string;
  metaTitle: string;
  metaDescription: string;
  isActive: boolean;
  isFeatured: boolean;
  icon: CategoryIconName | null;
};

export type AdminBrandPayload = { name: string; slug: string };

export type SaveResult<T> = { ok: true; data: T } | { ok: false; errors: Record<string, string>; message?: string };
export type DeleteResult = { ok: true } | { ok: false; message: string };

/** Categories can be at most this many levels deep (Accessories › Cable › HDMI Cable › Ugreen). */
export const MAX_CATEGORY_DEPTH = 4;

const baseUrl = adminBaseUrl;

const categoryBody = (p: AdminCategoryPayload) => ({
  name: p.name,
  slug: p.slug,
  parent_id: p.parentId,
  description: p.description,
  seo_content: p.seoContent,
  meta_title: p.metaTitle,
  meta_description: p.metaDescription,
  is_active: p.isActive,
  is_featured: p.isFeatured,
  icon: p.icon,
});

async function saveResult<T>(response: Response, what: string): Promise<SaveResult<T>> {
  if (response.status === 422) {
    const { errors, message } = await readValidation(response);
    return { ok: false, errors, message };
  }
  if (response.status === 404) {
    return { ok: false, errors: {}, message: `This ${what} no longer exists.` };
  }
  return { ok: true, data: (await readJson<{ data: T }>(response, `Saving the ${what}`)).data };
}

async function deleteResult(response: Response, what: string): Promise<DeleteResult> {
  if (response.status === 404) return { ok: true };
  if (response.status === 409 || response.status === 422) {
    const { message } = await readValidation(response);
    return { ok: false, message: message ?? `This ${what} can't be deleted.` };
  }
  if (!response.ok) throw new AdminApiError(`Deleting the ${what} failed with status ${response.status}`);
  return { ok: true };
}

/* ---------- Development mock: categories ---------- */

function devNodes(parentId: string | null, parentPath: string, counts: Map<string, number>): AdminCategoryNode[] {
  return devChildren(parentId).map((c) => {
    const path = parentPath ? `${parentPath}/${c.slug}` : c.slug;
    const children = devNodes(c.id, path, counts);
    const productCount = counts.get(c.id) ?? 0;
    return {
      id: c.id,
      parentId: c.parentId,
      slug: c.slug,
      path,
      name: c.name,
      isActive: c.isActive,
      isFeatured: c.isFeatured,
      icon: c.icon,
      productCount,
      totalProductCount: productCount + children.reduce((sum, child) => sum + child.totalProductCount, 0),
      children,
    };
  });
}

function toAdminCategory(c: DevCategory): AdminCategory {
  return {
    id: c.id,
    parentId: c.parentId,
    slug: c.slug,
    path: devCategoryPath(c.id),
    name: c.name,
    description: c.description,
    seoContent: c.seoContent,
    metaTitle: c.metaTitle,
    metaDescription: c.metaDescription,
    isActive: c.isActive,
    isFeatured: c.isFeatured,
    icon: c.icon,
    productCount: devProductCounts().byCategory.get(c.id) ?? 0,
    childCount: devChildren(c.id).length,
    stats: devCategoryStats(devDescendantIds(c.id)),
    updatedAt: c.updatedAt,
  };
}

/** Levels below the category, itself included (a leaf is 1). */
function devHeight(id: string): number {
  return 1 + Math.max(0, ...devChildren(id).map((child) => devHeight(child.id)));
}

function devSaveCategory(id: string | null, payload: AdminCategoryPayload): SaveResult<AdminCategory> {
  const { categories } = devCatalog();
  const existing = id ? categories.get(id) : undefined;
  if (id && !existing) return { ok: false, errors: {}, message: "This category no longer exists." };

  const errors: Record<string, string> = {};
  if (payload.parentId) {
    if (!categories.has(payload.parentId)) {
      errors.parent_id = "Choose a parent category from the list.";
    } else if (id && devDescendantIds(id).has(payload.parentId)) {
      errors.parent_id = "A category can't be moved inside itself or one of its sub-categories.";
    } else if (devCategoryTrail(payload.parentId).length + (id ? devHeight(id) : 1) > MAX_CATEGORY_DEPTH) {
      errors.parent_id = `Categories can be at most ${MAX_CATEGORY_DEPTH} levels deep.`;
    }
  }
  if ([...categories.values()].some((c) => c.slug === payload.slug && c.id !== id)) {
    errors.slug = "Another category already uses this URL.";
  } else if (!payload.parentId) {
    if (RESERVED_SLUGS.has(payload.slug)) {
      errors.slug = "This URL is reserved for a store page. Choose another.";
    } else if (devProductSlugTaken(payload.slug)) {
      errors.slug = "A product already uses this URL. Choose another.";
    }
  }
  if (Object.keys(errors).length > 0) return { ok: false, errors };

  const siblings = devChildren(payload.parentId).filter((c) => c.id !== id);
  const moved = !existing || existing.parentId !== payload.parentId;
  const featuredOrders = [...categories.values()].filter((c) => c.isFeatured).map((c) => c.featuredOrder);
  const record: DevCategory = {
    id: existing?.id ?? devNextId("cat"),
    parentId: payload.parentId,
    slug: payload.slug,
    name: payload.name,
    description: payload.description,
    seoContent: payload.seoContent,
    metaTitle: payload.metaTitle,
    metaDescription: payload.metaDescription,
    isActive: payload.isActive,
    isFeatured: payload.isFeatured,
    icon: payload.icon,
    // Newly featured tiles go last on the home page.
    featuredOrder:
      payload.isFeatured && !existing?.isFeatured ? Math.max(-1, ...featuredOrders) + 1 : (existing?.featuredOrder ?? 0),
    // New or moved categories go last among their new siblings.
    sortOrder: moved ? Math.max(-1, ...siblings.map((c) => c.sortOrder)) + 1 : existing.sortOrder,
    updatedAt: new Date().toISOString(),
  };
  categories.set(record.id, record);
  return { ok: true, data: toAdminCategory(record) };
}

function devDeleteCategory(id: string): DeleteResult {
  const { categories } = devCatalog();
  if (!categories.has(id)) return { ok: true };
  const children = devChildren(id).length;
  const products = devProductCounts().byCategory.get(id) ?? 0;
  if (children || products) {
    const parts = [
      children ? `${children} sub-${children === 1 ? "category" : "categories"}` : "",
      products ? `${products} ${products === 1 ? "product" : "products"}` : "",
    ].filter(Boolean);
    return { ok: false, message: `Move or delete its ${parts.join(" and ")} first.` };
  }
  categories.delete(id);
  return { ok: true };
}

function devFeatured(): AdminFeaturedCategory[] {
  return [...devCatalog().categories.values()]
    .filter((c): c is DevCategory & { icon: CategoryIconName } => c.isFeatured && c.icon !== null)
    .sort((a, b) => a.featuredOrder - b.featuredOrder)
    .map((c) => ({ id: c.id, name: c.name, path: devCategoryPath(c.id), icon: c.icon, isActive: c.isActive }));
}

/* ---------- Development mock: brands ---------- */

function toAdminBrand(brand: { id: string; name: string; slug: string; updatedAt: string }): AdminBrand {
  return { ...brand, productCount: devProductCounts().byBrand.get(brand.id) ?? 0 };
}

function devBrands(query: AdminBrandQuery): AdminBrandList {
  const words = (query.q ?? "").toLowerCase().split(/\s+/).filter(Boolean);
  const sort = query.sort || "name";
  const direction = sort.startsWith("-") ? -1 : 1;
  const list = devBrandList()
    .filter((b) => words.every((w) => `${b.name} ${b.slug}`.toLowerCase().includes(w)))
    .map(toAdminBrand)
    .sort((a, b) =>
      (sort.endsWith("products") ? a.productCount - b.productCount || a.name.localeCompare(b.name) : a.name.localeCompare(b.name)) *
      direction,
    );
  const total = list.length;
  const pageCount = Math.max(1, Math.ceil(total / query.perPage));
  const page = Math.min(Math.max(1, query.page), pageCount);
  return { data: list.slice((page - 1) * query.perPage, page * query.perPage), meta: { total, page, perPage: query.perPage, pageCount } };
}

function devSaveBrand(id: string | null, payload: AdminBrandPayload): SaveResult<AdminBrand> {
  const { brands } = devCatalog();
  const existing = id ? brands.get(id) : undefined;
  if (id && !existing) return { ok: false, errors: {}, message: "This brand no longer exists." };
  const others = [...brands.values()].filter((b) => b.id !== id);
  const errors: Record<string, string> = {};
  if (others.some((b) => b.name.toLowerCase() === payload.name.toLowerCase())) errors.name = "Another brand already has this name.";
  if (others.some((b) => b.slug === payload.slug)) errors.slug = "Another brand already uses this URL name.";
  if (Object.keys(errors).length > 0) return { ok: false, errors };
  const record = { id: existing?.id ?? devNextId("brand"), ...payload, updatedAt: new Date().toISOString() };
  brands.set(record.id, record);
  return { ok: true, data: toAdminBrand(record) };
}

function devDeleteBrand(id: string): DeleteResult {
  const products = devProductCounts().byBrand.get(id) ?? 0;
  if (products) {
    return { ok: false, message: `${products} ${products === 1 ? "product uses" : "products use"} this brand. Move them to another brand first.` };
  }
  devCatalog().brands.delete(id);
  return { ok: true };
}

/* ---------- API: categories ---------- */

export async function getAdminCategoryTree(token: string): Promise<AdminCategoryNode[]> {
  if (baseUrl()) {
    return (await readJson<{ data: AdminCategoryNode[] }>(await adminFetch(token, "/api/admin/categories"), "Admin categories")).data;
  }
  devOnly();
  return devNodes(null, "", devProductCounts().byCategory);
}

export async function getAdminCategory(token: string, id: string): Promise<AdminCategory | null> {
  if (baseUrl()) {
    const response = await adminFetch(token, `/api/admin/categories/${encodeURIComponent(id)}`);
    if (response.status === 404) return null;
    return (await readJson<{ data: AdminCategory }>(response, "Admin category")).data;
  }
  devOnly();
  const category = devCatalog().categories.get(id);
  return category ? toAdminCategory(category) : null;
}

export async function saveAdminCategory(
  token: string,
  id: string | null,
  payload: AdminCategoryPayload,
): Promise<SaveResult<AdminCategory>> {
  if (baseUrl()) {
    const path = id ? `/api/admin/categories/${encodeURIComponent(id)}` : "/api/admin/categories";
    return saveResult(await adminFetch(token, path, jsonBody(id ? "PUT" : "POST", categoryBody(payload))), "category");
  }
  devOnly();
  return devSaveCategory(id, payload);
}

export async function deleteAdminCategory(token: string, id: string): Promise<DeleteResult> {
  if (baseUrl()) {
    return deleteResult(await adminFetch(token, `/api/admin/categories/${encodeURIComponent(id)}`, { method: "DELETE" }), "category");
  }
  devOnly();
  return devDeleteCategory(id);
}

/** Saves the order of every child of `parentId` (null = top level). */
export async function reorderAdminCategories(token: string, parentId: string | null, ids: string[]): Promise<boolean> {
  if (baseUrl()) {
    const response = await adminFetch(token, "/api/admin/categories/reorder", jsonBody("POST", { parent_id: parentId, ids }));
    if (response.status === 422) return false;
    if (!response.ok) throw new AdminApiError(`Reordering categories failed with status ${response.status}`);
    return true;
  }
  devOnly();
  const siblings = devChildren(parentId);
  if (siblings.length !== ids.length || !siblings.every((c) => ids.includes(c.id))) return false;
  const { categories } = devCatalog();
  ids.forEach((id, index) => {
    const category = categories.get(id);
    if (category) categories.set(id, { ...category, sortOrder: index });
  });
  return true;
}

export async function getAdminFeaturedCategories(token: string): Promise<AdminFeaturedCategory[]> {
  if (baseUrl()) {
    return (await readJson<{ data: AdminFeaturedCategory[] }>(await adminFetch(token, "/api/admin/categories/featured"), "Featured categories")).data;
  }
  devOnly();
  return devFeatured();
}

/** New order of the home page tiles; categories left out stop being featured. */
export async function saveAdminFeaturedCategories(token: string, ids: string[]): Promise<void> {
  if (baseUrl()) {
    const response = await adminFetch(token, "/api/admin/categories/featured", jsonBody("PUT", { ids }));
    if (!response.ok) throw new AdminApiError(`Saving the home page categories failed with status ${response.status}`);
    return;
  }
  devOnly();
  const { categories } = devCatalog();
  const now = new Date().toISOString();
  for (const category of categories.values()) {
    const index = ids.indexOf(category.id);
    if (index >= 0) categories.set(category.id, { ...category, featuredOrder: index });
    else if (category.isFeatured) categories.set(category.id, { ...category, isFeatured: false, updatedAt: now });
  }
}

/* ---------- API: brands ---------- */

export async function listAdminBrands(token: string, query: AdminBrandQuery): Promise<AdminBrandList> {
  if (baseUrl()) {
    const params = new URLSearchParams({ page: String(query.page), per_page: String(query.perPage) });
    if (query.q) params.set("q", query.q);
    if (query.sort) params.set("sort", query.sort);
    return readJson(await adminFetch(token, `/api/admin/brands?${params}`), "Admin brands");
  }
  devOnly();
  return devBrands(query);
}

export async function saveAdminBrand(token: string, id: string | null, payload: AdminBrandPayload): Promise<SaveResult<AdminBrand>> {
  if (baseUrl()) {
    const path = id ? `/api/admin/brands/${encodeURIComponent(id)}` : "/api/admin/brands";
    return saveResult(await adminFetch(token, path, jsonBody(id ? "PUT" : "POST", payload)), "brand");
  }
  devOnly();
  return devSaveBrand(id, payload);
}

export async function deleteAdminBrand(token: string, id: string): Promise<DeleteResult> {
  if (baseUrl()) {
    return deleteResult(await adminFetch(token, `/api/admin/brands/${encodeURIComponent(id)}`, { method: "DELETE" }), "brand");
  }
  devOnly();
  return devDeleteBrand(id);
}

export { AdminApiError };
