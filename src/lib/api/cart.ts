import { cacheLife, cacheTag, io } from "next/cache";
import { apiBase } from "@/lib/api/config";
import { products } from "@/data/products";
import { devStore } from "@/lib/api/account";
import { CHECKOUT_CACHE_TAG } from "@/lib/api/cache-tags";
import {
  devPaymentMethods,
  devPromos,
  devShippingMethods,
  promoDiscount,
  promoStatus,
  recordDevPromoUse,
} from "@/lib/api/dev-checkout";
import { CART_MAX_QUANTITY, REWARD_POINT_VALUE } from "@/lib/site";
import { formatBdt } from "@/lib/format";
import type { AccountSession, DeliveryAddress, OrderDetail } from "@/types/account";
import type { CartItemInput, CartLine, CartQuote, CartQuoteRequest, PaymentMethod, ShippingMethod } from "@/types/cart";

/*
 * Cart pricing and orders. Prices, promo codes and reward points are always
 * decided here (the browser only sends product ids and quantities).
 * Laravel equivalents:
 *   GET  /api/checkout/options → { shipping_methods, payment_methods }
 *   POST /api/cart/quote   { items: [{ product_id, quantity }], promo_code, reward_points, shipping_method }
 *                          → CartQuote (same shape and camelCase keys as the TS type)   (Bearer token optional: reward points)
 *   POST /api/orders       { items, promo_code, reward_points, shipping_method, payment_method,
 *                            address, note, save_address }   (Bearer token)
 *                          → { order: { number }, payment_url? }   | 422 { message, errors }
 *   GET  /api/orders/{number} → OrderDetail
 */

export type CheckoutOptions = { shippingMethods: ShippingMethod[]; paymentMethods: PaymentMethod[] };

/**
 * Delivery and payment methods shown at checkout (Laravel while feature "cart" is on).
 * Admin Store Settings saves call updateTag(CHECKOUT_CACHE_TAG).
 */
export async function getCheckoutOptions(): Promise<CheckoutOptions> {
  "use cache";
  cacheLife("minutes");
  cacheTag(CHECKOUT_CACHE_TAG);
  const baseUrl = apiBase("cart");
  if (baseUrl) {
    const response = await fetch(`${baseUrl}/api/checkout/options`, { headers: { Accept: "application/json" } });
    if (!response.ok) {
      throw new Error(`GET /api/checkout/options failed with status ${response.status}`);
    }
    const data = (await response.json()) as { shipping_methods: ShippingMethod[]; payment_methods: PaymentMethod[] };
    return { shippingMethods: data.shipping_methods, paymentMethods: data.payment_methods };
  }
  // Development mock: the methods turned on in admin Store Settings, in their order.
  return {
    shippingMethods: devShippingMethods()
      .filter((method) => method.isActive)
      .map(({ id, label, fee, eta }) => ({ id, label, fee, eta })),
    paymentMethods: devPaymentMethods()
      .filter((method) => method.isActive)
      .map(({ id, label, description }) => ({ id, label, description })),
  };
}

const MAX_LINES = 50;
const ORDERABLE = new Set(["in_stock", "pre_order"]);

/** Untrusted input → unique ids with whole quantities in 1…CART_MAX_QUANTITY. */
export function sanitizeItems(items: unknown): CartItemInput[] {
  if (!Array.isArray(items)) {
    return [];
  }
  const merged = new Map<string, number>();
  for (const item of items.slice(0, MAX_LINES)) {
    const productId = typeof item?.productId === "string" ? item.productId : "";
    const quantity = Math.floor(Number(item?.quantity));
    if (/^[\w-]{1,64}$/.test(productId) && quantity > 0) {
      merged.set(productId, Math.min(CART_MAX_QUANTITY, (merged.get(productId) ?? 0) + quantity));
    }
  }
  return [...merged].map(([productId, quantity]) => ({ productId, quantity }));
}

export async function getCartQuote(request: CartQuoteRequest, session: AccountSession | null, token?: string): Promise<CartQuote> {
  const baseUrl = apiBase("cart");
  if (baseUrl) {
    const response = await fetch(`${baseUrl}/api/cart/quote`, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({
        items: request.items.map((item) => ({ product_id: item.productId, quantity: item.quantity })),
        promo_code: request.promoCode ?? null,
        reward_points: request.rewardPoints ?? 0,
        shipping_method: request.shippingMethod ?? null,
      }),
      cache: "no-store",
    });
    if (!response.ok) {
      throw new Error(`Cart quote failed with status ${response.status}`);
    }
    return (await response.json()) as CartQuote;
  }
  await io(); // the mock reads the clock (promo code dates)
  return mockQuote(request, session);
}

function mockQuote(request: CartQuoteRequest, session: AccountSession | null): CartQuote {
  const lines: CartLine[] = sanitizeItems(request.items).flatMap(({ productId, quantity }) => {
    const product = products.find((item) => item.id === productId);
    if (!product) {
      return [];
    }
    return [
      {
        productId,
        slug: product.slug,
        name: product.name,
        image: product.image,
        price: product.price,
        originalPrice: Math.max(product.originalPrice, product.price),
        quantity,
        lineTotal: product.price * quantity,
        stockStatus: product.stockStatus,
        available: ORDERABLE.has(product.stockStatus),
        maxQuantity: CART_MAX_QUANTITY,
      },
    ];
  });

  const orderable = lines.filter((line) => line.available);
  const subtotal = orderable.reduce((sum, line) => sum + line.lineTotal, 0);
  const savings = orderable.reduce((sum, line) => sum + (line.originalPrice - line.price) * line.quantity, 0);

  let promo: CartQuote["promo"] = null;
  let promoError: string | undefined;
  const code = request.promoCode?.trim().toUpperCase();
  if (code) {
    // Codes from admin Promo Codes (dev mock). Per-customer limits are only checked by Laravel.
    const rule = devPromos().find((item) => item.code === code);
    const status = rule ? promoStatus(rule, Date.now()) : "off";
    if (!rule || status === "off" || status === "scheduled") {
      promoError = "This promo code is not valid.";
    } else if (status === "expired" || status === "used_up") {
      promoError = "This promo code has expired.";
    } else if (subtotal < rule.minSubtotal) {
      promoError = `Add ${formatBdt(rule.minSubtotal - subtotal)} more to use ${rule.code}.`;
    } else {
      promo = { code: rule.code, label: rule.label, discount: promoDiscount(rule, subtotal) };
    }
  }

  const availablePoints = session ? session.rewardPoints : null;
  let reward: CartQuote["reward"] = null;
  let rewardError: string | undefined;
  const requested = Math.floor(Number(request.rewardPoints) || 0);
  if (requested > 0) {
    if (availablePoints === null) {
      rewardError = "Log in to use your reward points.";
    } else if (requested > availablePoints) {
      rewardError = `You have ${availablePoints} reward point${availablePoints === 1 ? "" : "s"}.`;
    } else {
      const remaining = subtotal - (promo?.discount ?? 0);
      const discount = Math.min(requested * REWARD_POINT_VALUE, remaining);
      if (discount > 0) {
        reward = { points: Math.ceil(discount / REWARD_POINT_VALUE), discount };
      }
    }
  }

  const method = devShippingMethods().find((item) => item.isActive && item.id === request.shippingMethod);
  const shipping = method && orderable.length > 0 ? method.fee : null;

  return {
    lines,
    itemCount: orderable.reduce((sum, line) => sum + line.quantity, 0),
    subtotal,
    savings,
    promo,
    promoError,
    reward,
    rewardError,
    availablePoints,
    shipping,
    total: Math.max(0, subtotal - (promo?.discount ?? 0) - (reward?.discount ?? 0)) + (shipping ?? 0),
    hasUnavailable: lines.some((line) => !line.available) || lines.length < sanitizeItems(request.items).length,
  };
}

export type PlaceOrderInput = {
  items: CartItemInput[];
  promoCode: string | null;
  rewardPoints: number;
  shippingMethod: string;
  paymentMethod: string;
  address: DeliveryAddress;
  note: string;
  saveAddress: boolean;
};

export type PlaceOrderResult =
  | { ok: true; orderNumber: string; paymentUrl?: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

export async function placeOrder(token: string, session: AccountSession, input: PlaceOrderInput): Promise<PlaceOrderResult> {
  const baseUrl = apiBase("orders");
  if (baseUrl) {
    const response = await fetch(`${baseUrl}/api/orders`, {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        items: input.items.map((item) => ({ product_id: item.productId, quantity: item.quantity })),
        promo_code: input.promoCode,
        reward_points: input.rewardPoints,
        shipping_method: input.shippingMethod,
        payment_method: input.paymentMethod,
        address: input.address,
        note: input.note,
        save_address: input.saveAddress,
      }),
      cache: "no-store",
    });
    const data = (await response.json().catch(() => ({}))) as {
      order?: { number: string };
      payment_url?: string;
      message?: string;
    };
    if (response.ok && data.order) {
      return { ok: true, orderNumber: data.order.number, paymentUrl: data.payment_url };
    }
    if (response.status === 422) {
      return { ok: false, error: data.message ?? "Please check your order and try again." };
    }
    throw new Error(`Place order failed with status ${response.status}`);
  }

  if (process.env.NODE_ENV === "production") {
    throw new Error("The Laravel API is not configured for orders (API_BASE_URL / API_FEATURES)");
  }

  // Development mock: re-price on the server (Laravel's quote while feature "cart" is on), then record
  // the order on the account.
  const quote = await getCartQuote(
    { items: input.items, promoCode: input.promoCode, rewardPoints: input.rewardPoints, shippingMethod: input.shippingMethod },
    session,
    token,
  );
  if (quote.lines.length === 0) {
    return { ok: false, error: "Your cart is empty." };
  }
  if (quote.hasUnavailable) {
    return { ok: false, error: "Some products in your cart are no longer available. Please review your cart." };
  }
  if (quote.promoError || quote.rewardError) {
    return { ok: false, error: quote.promoError ?? quote.rewardError! };
  }

  const store = devStore(session.customer.id);
  const number = `MM-${100100 + store.orders.length + 1}`;
  const discount = (quote.promo?.discount ?? 0) + (quote.reward?.discount ?? 0);
  const order: OrderDetail = {
    id: crypto.randomUUID(),
    number,
    placedAt: new Date().toISOString(),
    total: quote.total,
    paymentStatus: "unpaid",
    status: "pending",
    lines: quote.lines.map(({ productId, slug, name, image, price, quantity, lineTotal }) => {
      const product = products.find((item) => item.id === productId);
      return { productId, slug, name, image, price, quantity, lineTotal, sku: product?.sku ?? null, warranty: product?.warranty ?? null };
    }),
    subtotal: quote.subtotal,
    discount,
    shipping: quote.shipping ?? 0,
    shippingMethod: devShippingMethods().find((item) => item.id === input.shippingMethod)?.label ?? input.shippingMethod,
    paymentMethod: devPaymentMethods().find((item) => item.id === input.paymentMethod)?.label ?? input.paymentMethod,
    address: input.address,
    note: input.note || undefined,
  };
  store.orders.unshift({
    id: order.id,
    number,
    placedAt: order.placedAt,
    total: order.total,
    paymentStatus: order.paymentStatus,
    status: order.status,
  });
  store.orderDetails.set(number, order);
  if (quote.promo) {
    recordDevPromoUse(quote.promo.code, quote.promo.discount);
  }
  store.rewardPoints -= quote.reward?.points ?? 0;
  if (input.saveAddress) {
    store.address = input.address;
  }
  return { ok: true, orderNumber: number };
}

export async function getOrderDetail(token: string, session: AccountSession, number: string): Promise<OrderDetail | null> {
  const baseUrl = apiBase("orders");
  if (baseUrl) {
    const response = await fetch(`${baseUrl}/api/orders/${encodeURIComponent(number)}`, {
      headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    if (response.status === 404) {
      return null;
    }
    if (!response.ok) {
      throw new Error(`GET order failed with status ${response.status}`);
    }
    return (await response.json()) as OrderDetail;
  }
  return devStore(session.customer.id).orderDetails.get(number) ?? null;
}
