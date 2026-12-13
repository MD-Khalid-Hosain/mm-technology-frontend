"use server";

import { updateTag } from "next/cache";
import { parseBrandForm } from "@/lib/admin-catalog-form";
import { requireAdmin } from "@/lib/api/admin-auth";
import { AdminApiError, deleteAdminBrand, saveAdminBrand } from "@/lib/api/admin-catalog";
import { CATALOG_CACHE_TAG } from "@/lib/api/cache-tags";
import type { CatalogFormState } from "@/types/admin-catalog";

const UNAVAILABLE = "Could not reach the server. Nothing was saved; please try again.";
const FIX_FIELDS = "Please fix the highlighted fields.";

/** Create (brandId null) or rename a brand from the brand dialog. */
export async function saveBrand(brandId: string | null, _previous: CatalogFormState, form: FormData): Promise<CatalogFormState> {
  const { token } = await requireAdmin("/admin/brands");
  const parsed = parseBrandForm(form);
  if (!parsed.ok) return { errors: parsed.errors, message: FIX_FIELDS };
  try {
    const result = await saveAdminBrand(token, brandId, parsed.payload);
    if (!result.ok) {
      return { errors: result.errors, message: result.message ?? (Object.keys(result.errors).length ? FIX_FIELDS : UNAVAILABLE) };
    }
    updateTag(CATALOG_CACHE_TAG);
    return { savedId: result.data.id, savedAt: Date.now() };
  } catch (error) {
    console.error(error);
    return { message: error instanceof AdminApiError ? error.message : UNAVAILABLE };
  }
}

export async function deleteBrand(brandId: string): Promise<{ ok: boolean; message: string }> {
  const { token } = await requireAdmin("/admin/brands");
  if (typeof brandId !== "string" || !brandId) return { ok: false, message: "Nothing to delete." };
  try {
    const result = await deleteAdminBrand(token, brandId);
    if (!result.ok) return result;
    updateTag(CATALOG_CACHE_TAG);
    return { ok: true, message: "Brand deleted" };
  } catch (error) {
    console.error(error);
    return { ok: false, message: error instanceof AdminApiError ? error.message : UNAVAILABLE };
  }
}
