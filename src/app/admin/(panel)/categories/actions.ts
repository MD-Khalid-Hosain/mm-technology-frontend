"use server";

import { updateTag } from "next/cache";
import { parseCategoryForm } from "@/lib/admin-catalog-form";
import { requireAdmin } from "@/lib/api/admin-auth";
import {
  AdminApiError,
  deleteAdminCategory,
  reorderAdminCategories,
  saveAdminCategory,
  saveAdminFeaturedCategories,
} from "@/lib/api/admin-catalog";
import { CATALOG_CACHE_TAG } from "@/lib/api/cache-tags";
import type { CatalogFormState } from "@/types/admin-catalog";

const UNAVAILABLE = "Could not reach the server. Nothing was saved; please try again.";
const FIX_FIELDS = "Please fix the highlighted fields.";

type ActionResult = { ok: boolean; message: string };

const failure = (error: unknown): ActionResult => {
  console.error(error);
  return { ok: false, message: error instanceof AdminApiError ? error.message : UNAVAILABLE };
};

const ids = (value: unknown) =>
  Array.isArray(value) ? value.filter((id): id is string => typeof id === "string").slice(0, 500) : [];

/** Create (categoryId null) or update a category from the category form. */
export async function saveCategory(categoryId: string | null, _previous: CatalogFormState, form: FormData): Promise<CatalogFormState> {
  const { token } = await requireAdmin(categoryId ? `/admin/categories/${categoryId}/edit` : "/admin/categories/new");
  const parsed = parseCategoryForm(form);
  if (!parsed.ok) return { errors: parsed.errors, message: FIX_FIELDS };
  try {
    const result = await saveAdminCategory(token, categoryId, parsed.payload);
    if (!result.ok) {
      return { errors: result.errors, message: result.message ?? (Object.keys(result.errors).length ? FIX_FIELDS : UNAVAILABLE) };
    }
    updateTag(CATALOG_CACHE_TAG);
    return { savedId: result.data.id, savedAt: Date.now() };
  } catch (error) {
    return { message: failure(error).message };
  }
}

export async function deleteCategory(categoryId: string): Promise<ActionResult> {
  const { token } = await requireAdmin("/admin/categories");
  if (typeof categoryId !== "string" || !categoryId) return { ok: false, message: "Nothing to delete." };
  try {
    const result = await deleteAdminCategory(token, categoryId);
    if (!result.ok) return result;
    updateTag(CATALOG_CACHE_TAG);
    return { ok: true, message: "Category deleted" };
  } catch (error) {
    return failure(error);
  }
}

/** New order of all children of `parentId` (null = top level). */
export async function reorderCategories(parentId: string | null, orderedIds: string[]): Promise<ActionResult> {
  const { token } = await requireAdmin("/admin/categories");
  const list = ids(orderedIds);
  if (list.length === 0) return { ok: false, message: "Nothing to reorder." };
  try {
    const ok = await reorderAdminCategories(token, typeof parentId === "string" ? parentId : null, list);
    if (!ok) return { ok: false, message: "The categories changed in the meantime. Reload the page and try again." };
    updateTag(CATALOG_CACHE_TAG);
    return { ok: true, message: "Order saved" };
  } catch (error) {
    return failure(error);
  }
}

/** Home page tiles in their new order; categories left out stop being featured. */
export async function saveFeaturedCategories(orderedIds: string[]): Promise<ActionResult> {
  const { token } = await requireAdmin("/admin/categories?tab=home");
  try {
    await saveAdminFeaturedCategories(token, ids(orderedIds));
    updateTag(CATALOG_CACHE_TAG);
    return { ok: true, message: "Home page categories saved" };
  } catch (error) {
    return failure(error);
  }
}
