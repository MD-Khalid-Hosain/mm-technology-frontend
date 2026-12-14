"use server";

import { refresh, updateTag } from "next/cache";
import { orderStatusLabel, paymentStatusLabel } from "@/components/admin/ui/Badge";
import { requireAdmin } from "@/lib/api/admin-auth";
import {
  AdminApiError,
  addOrderNote,
  changeOrderStatus,
  ORDER_STATUSES,
  PAYMENT_STATUSES,
  setOrderPaymentStatus,
  type OrderChange,
} from "@/lib/api/admin-orders";
import { CATALOG_CACHE_TAG } from "@/lib/api/cache-tags";
import type { OrderStatus, PaymentStatus } from "@/types/account";
import type { OrderActionResult } from "@/types/admin-order";

const UNAVAILABLE = "Could not reach the server. Nothing was changed; please try again.";
const NOTE_MAX = 1000;
const STATUS_NOTE_MAX = 500;

const validNumber = (number: unknown): number is string => typeof number === "string" && /^[A-Z0-9-]{1,30}$/i.test(number);

/** Runs one order change; on success the detail page re-renders with the saved order. */
async function run(number: string, change: (token: string, staffName: string) => Promise<OrderChange>, done: string): Promise<OrderActionResult> {
  const { token, admin } = await requireAdmin(`/admin/orders/${encodeURIComponent(number)}`);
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

export async function updateOrderStatus(
  number: string,
  input: { status: OrderStatus; note: string; notify: boolean },
): Promise<OrderActionResult> {
  if (!validNumber(number) || !ORDER_STATUSES.includes(input?.status)) {
    return { ok: false, message: "Choose a status." };
  }
  const note = String(input.note ?? "").trim();
  if (note.length > STATUS_NOTE_MAX) {
    return { ok: false, message: `Keep the note to ${STATUS_NOTE_MAX} characters or fewer.` };
  }
  const result = await run(
    number,
    (token, staffName) => changeOrderStatus(token, number, { status: input.status, note, notify: Boolean(input.notify) }, staffName),
    `Order marked ${orderStatusLabel(input.status)}`,
  );
  // Cancelling returns stock to the store.
  if (result.ok && input.status === "cancelled") updateTag(CATALOG_CACHE_TAG);
  return result;
}

export async function updatePaymentStatus(number: string, paymentStatus: PaymentStatus): Promise<OrderActionResult> {
  if (!validNumber(number) || !PAYMENT_STATUSES.includes(paymentStatus)) {
    return { ok: false, message: "Choose a payment status." };
  }
  return run(
    number,
    (token, staffName) => setOrderPaymentStatus(token, number, paymentStatus, staffName),
    `Payment marked ${paymentStatusLabel(paymentStatus)}`,
  );
}

export async function addNote(number: string, body: string): Promise<OrderActionResult> {
  const text = String(body ?? "").trim();
  if (!validNumber(number) || !text) return { ok: false, message: "Write a note first." };
  if (text.length > NOTE_MAX) return { ok: false, message: `Keep the note to ${NOTE_MAX} characters or fewer.` };
  return run(number, (token, staffName) => addOrderNote(token, number, text, staffName), "Note added");
}
