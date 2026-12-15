"use server";

import { refresh } from "next/cache";
import { parsePromoForm } from "@/lib/admin-promo-form";
import { requireAdmin } from "@/lib/api/admin-auth";
import { AdminApiError, deleteAdminPromo, saveAdminPromo, setAdminPromoActive, type PromoChange } from "@/lib/api/admin-promos";
import type { PromoActionResult, PromoFormState } from "@/types/admin-promo";

const UNAVAILABLE = "Could not reach the server. Nothing was saved; please try again.";
const FIX_FIELDS = "Please fix the highlighted fields.";

const validId = (id: unknown): id is string => typeof id === "string" && /^[\w-]{1,40}$/.test(id);

/** Create (promoId null) or update a promo code from the add / edit page. */
export async function savePromo(promoId: string | null, _previous: PromoFormState, form: FormData): Promise<PromoFormState> {
  if (promoId !== null && !validId(promoId)) return { message: "This promo code no longer exists." };
  const { token } = await requireAdmin(promoId ? `/admin/promo-codes/${encodeURIComponent(promoId)}/edit` : "/admin/promo-codes/new");
  const parsed = parsePromoForm(form);
  if (!parsed.ok) return { errors: parsed.errors, message: FIX_FIELDS };
  try {
    const result = await saveAdminPromo(token, promoId, parsed.input);
    if (!result.ok) {
      return { errors: result.errors, message: result.message ?? (Object.keys(result.errors).length ? FIX_FIELDS : UNAVAILABLE) };
    }
    return { savedAt: Date.now() };
  } catch (error) {
    console.error(error);
    return { message: error instanceof AdminApiError ? error.message : UNAVAILABLE };
  }
}

async function run(change: (token: string) => Promise<PromoChange>, done: string): Promise<PromoActionResult> {
  const { token } = await requireAdmin("/admin/promo-codes");
  try {
    const result = await change(token);
    if (!result.ok) return result;
    refresh();
    return { ok: true, message: done };
  } catch (error) {
    console.error(error);
    return { ok: false, message: error instanceof AdminApiError ? error.message : UNAVAILABLE };
  }
}

/** Turn a code on or off (list menu and edit page). */
export async function setPromoActiveAction(id: string, isActive: boolean): Promise<PromoActionResult> {
  if (!validId(id)) return { ok: false, message: "This promo code no longer exists." };
  return run((token) => setAdminPromoActive(token, id, isActive === true), isActive ? "Promo code turned on" : "Promo code turned off");
}

export async function deletePromoAction(id: string): Promise<PromoActionResult> {
  if (!validId(id)) return { ok: false, message: "This promo code no longer exists." };
  return run((token) => deleteAdminPromo(token, id), "Promo code deleted");
}
