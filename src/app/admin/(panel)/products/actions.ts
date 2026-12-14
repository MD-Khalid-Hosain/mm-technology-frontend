"use server";

import { updateTag } from "next/cache";
import { parseProductForm } from "@/lib/admin-product-form";
import { requireAdmin } from "@/lib/api/admin-auth";
import { AdminApiError, bulkUpdateAdminProducts, saveAdminProduct } from "@/lib/api/admin-products";
import { CATALOG_CACHE_TAG } from "@/lib/api/cache-tags";
import type { BulkProductAction, ProductFormState } from "@/types/admin-product";
import type { StockStatus } from "@/types/product";

const UNAVAILABLE = "Could not reach the server. Your changes were not saved; please try again.";

/** Create (productId null) or update a product from the product form. */
export async function saveProduct(
  productId: string | null,
  _previous: ProductFormState,
  form: FormData,
): Promise<ProductFormState> {
  const { token } = await requireAdmin(productId ? `/admin/products/${productId}/edit` : "/admin/products/new");

  const parsed = parseProductForm(form);
  if (!parsed.ok) {
    return { errors: parsed.errors, message: "Please fix the highlighted fields." };
  }

  try {
    const result = await saveAdminProduct(token, productId, parsed.payload, parsed.newImages);
    if (!result.ok) {
      const hasFieldErrors = Object.keys(result.errors).length > 0;
      return { errors: result.errors, message: result.message ?? (hasFieldErrors ? "Please fix the highlighted fields." : UNAVAILABLE) };
    }
    updateTag(CATALOG_CACHE_TAG);
    return { savedId: result.product.id, savedAt: Date.now() };
  } catch (error) {
    console.error(error);
    return { message: error instanceof AdminApiError ? error.message : UNAVAILABLE };
  }
}

const STOCK: StockStatus[] = ["in_stock", "out_of_stock", "pre_order", "upcoming"];

/** Delete, publish, unpublish or set stock for several products from the list. */
export async function bulkProducts(
  request: BulkProductAction,
): Promise<{ ok: boolean; message: string; detail?: string }> {
  const { token } = await requireAdmin("/admin/products");

  const ids = Array.isArray(request.ids) ? request.ids.filter((id) => typeof id === "string").slice(0, 200) : [];
  const valid =
    ids.length > 0 &&
    (["delete", "publish", "unpublish"].includes(request.action) ||
      (request.action === "stock" && STOCK.includes(request.stockStatus)));
  if (!valid) {
    return { ok: false, message: "Nothing to update." };
  }

  try {
    const updated = await bulkUpdateAdminProducts(token, { ...request, ids });
    updateTag(CATALOG_CACHE_TAG);
    if (request.action === "publish" && updated < ids.length) {
      // Laravel leaves products without images as drafts (a published product needs an image).
      const skipped = ids.length - updated;
      const noImage = skipped === 1 ? "1 product has no image" : `${skipped} products have no image`;
      if (updated === 0) {
        return { ok: false, message: `${noImage}. Add an image before publishing.` };
      }
      return {
        ok: true,
        message: `${updated} of ${ids.length} products published`,
        detail: `${noImage} and stayed a draft. Add an image, then publish ${skipped === 1 ? "it" : "them"}.`,
      };
    }
    const noun = updated === 1 ? "product" : "products";
    const verb = { delete: "deleted", publish: "published", unpublish: "moved to drafts", stock: "updated" }[request.action];
    return { ok: true, message: `${updated} ${noun} ${verb}` };
  } catch (error) {
    console.error(error);
    return { ok: false, message: error instanceof AdminApiError ? error.message : UNAVAILABLE };
  }
}
