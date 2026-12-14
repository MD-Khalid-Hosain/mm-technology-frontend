"use server";

import { redirect } from "next/navigation";
import { getCurrentSession, getSessionToken } from "@/lib/api/account";
import { getCheckoutOptions, placeOrder, sanitizeItems } from "@/lib/api/cart";
import { normalizeBdPhone } from "@/lib/validation";
import type { DeliveryAddress } from "@/types/account";
import type { CheckoutState } from "@/types/cart";

/** Validates the checkout form and places the order; the server re-prices everything. */
export async function placeOrderAction(_previous: CheckoutState, formData: FormData): Promise<CheckoutState> {
  const [token, session] = await Promise.all([getSessionToken(), getCurrentSession()]);
  if (!token || !session) {
    redirect("/login?next=/checkout");
  }

  const text = (key: string, max = 200) => String(formData.get(key) ?? "").trim().replace(/\s+/g, " ").slice(0, max);
  const address: DeliveryAddress = {
    name: text("name", 60),
    phone: text("phone", 20),
    district: text("district", 60),
    area: text("area", 60),
    address: text("address"),
  };
  const shippingMethod = text("shippingMethod", 40);
  const paymentMethod = text("paymentMethod", 40);
  const note = String(formData.get("note") ?? "").trim().slice(0, 500);
  // Checkboxes too: React resets the form after the action, so they come back from `values`.
  const values = {
    ...address,
    shippingMethod,
    paymentMethod,
    note,
    terms: formData.get("terms") === "on" ? "on" : "",
    saveAddress: formData.get("saveAddress") === "on" ? "on" : "",
  };

  let items: unknown = [];
  try {
    items = JSON.parse(String(formData.get("items") ?? "[]"));
  } catch {
    items = [];
  }
  const cartItems = sanitizeItems(items);
  if (cartItems.length === 0) {
    return { error: "Your cart is empty.", values };
  }

  const { shippingMethods, paymentMethods } = await getCheckoutOptions();
  const phone = normalizeBdPhone(address.phone);
  const fieldErrors: CheckoutState["fieldErrors"] = {};
  if (address.name.length < 2) fieldErrors.name = "Enter the receiver's full name.";
  if (!address.phone) fieldErrors.phone = "Enter a mobile number for delivery.";
  else if (!phone) fieldErrors.phone = "Enter a valid 11-digit mobile number (01XXXXXXXXX).";
  if (!address.district) fieldErrors.district = "Enter your district or city.";
  if (!address.area) fieldErrors.area = "Enter your area or thana.";
  if (address.address.length < 5) fieldErrors.address = "Enter your house, road and block / village.";
  if (!shippingMethods.some((method) => method.id === shippingMethod)) fieldErrors.shippingMethod = "Choose a delivery method.";
  if (!paymentMethods.some((method) => method.id === paymentMethod)) fieldErrors.paymentMethod = "Choose a payment method.";
  if (formData.get("terms") !== "on") fieldErrors.terms = "Please accept the terms and conditions to place your order.";
  if (Object.keys(fieldErrors).length > 0) {
    return { fieldErrors, values };
  }

  try {
    const result = await placeOrder(token, session, {
      items: cartItems,
      promoCode: text("promoCode", 40) || null,
      rewardPoints: Math.max(0, Math.floor(Number(formData.get("rewardPoints")) || 0)),
      shippingMethod,
      paymentMethod,
      address: { ...address, phone: phone! },
      note,
      saveAddress: formData.get("saveAddress") === "on",
    });
    if (!result.ok) {
      return { error: result.error, values };
    }
    return { orderNumber: result.orderNumber, paymentUrl: result.paymentUrl };
  } catch (error) {
    console.error(error);
    return { error: "We couldn't place your order. Please try again in a moment.", values };
  }
}
