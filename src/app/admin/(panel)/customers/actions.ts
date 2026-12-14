"use server";

import { refresh } from "next/cache";
import { requireAdmin } from "@/lib/api/admin-auth";
import {
  AdminApiError,
  BLOCK_REASON_MAX,
  BLOCK_REASON_MIN,
  blockCustomer,
  unblockCustomer,
  type CustomerChange,
} from "@/lib/api/admin-customers";
import type { CustomerActionResult } from "@/types/admin-customer";

const UNAVAILABLE = "Could not reach the server. Nothing was changed; please try again.";

const validId = (id: unknown): id is string => typeof id === "string" && /^[\w-]{1,40}$/.test(id);

/** Runs one change; on success the customer page re-renders with the saved account. */
async function run(id: string, change: (token: string, staffName: string) => Promise<CustomerChange>, done: string): Promise<CustomerActionResult> {
  const { token, admin } = await requireAdmin(`/admin/customers/${encodeURIComponent(id)}`);
  try {
    const result = await change(token, admin.name);
    if (!result.ok) return result;
    refresh();
    return { ok: true, message: done };
  } catch (error) {
    console.error(error);
    return { ok: false, message: error instanceof AdminApiError ? error.message : UNAVAILABLE };
  }
}

export async function blockCustomerAction(id: string, reason: string): Promise<CustomerActionResult> {
  const text = String(reason ?? "").trim();
  if (!validId(id)) return { ok: false, message: "This customer no longer exists." };
  if (text.length < BLOCK_REASON_MIN) {
    return { ok: false, field: "reason", message: "Write why you're blocking this customer." };
  }
  if (text.length > BLOCK_REASON_MAX) {
    return { ok: false, field: "reason", message: `Keep the reason to ${BLOCK_REASON_MAX} characters or fewer.` };
  }
  return run(id, (token, staffName) => blockCustomer(token, id, text, staffName), "Customer blocked");
}

export async function unblockCustomerAction(id: string): Promise<CustomerActionResult> {
  if (!validId(id)) return { ok: false, message: "This customer no longer exists." };
  return run(id, (token) => unblockCustomer(token, id), "Customer unblocked");
}
