import type { StockStatus } from "@/types/product";
import type { AuthFormState } from "@/types/auth";
import type { DeliveryAddress } from "@/types/account";

/** What the browser keeps: product ids and quantities only. Prices always come from the server. */
export type CartItemInput = { productId: string; quantity: number };

/** Request for a priced cart. */
export type CartQuoteRequest = {
  items: CartItemInput[];
  promoCode?: string | null;
  /** Reward points the customer wants to redeem. */
  rewardPoints?: number;
  /** Checkout only: adds the delivery fee. */
  shippingMethod?: string | null;
};

export type CartLine = {
  productId: string;
  slug: string;
  name: string;
  image: string;
  /** Current unit price. */
  price: number;
  /** Regular unit price (≥ price). */
  originalPrice: number;
  quantity: number;
  lineTotal: number;
  stockStatus: StockStatus;
  /** False when the product cannot be ordered (sold out, coming soon, removed). */
  available: boolean;
  maxQuantity: number;
};

export type CartQuote = {
  lines: CartLine[];
  /** Units of orderable lines. */
  itemCount: number;
  /** Orderable lines at current prices. */
  subtotal: number;
  /** Saved against regular prices. */
  savings: number;
  promo: { code: string; label: string; discount: number } | null;
  promoError?: string;
  /** Points redeemed and their value. */
  reward: { points: number; discount: number } | null;
  rewardError?: string;
  /** The customer's point balance; null for guests. */
  availablePoints: number | null;
  /** Null until a delivery method is chosen (cart page: "Calculated at checkout"). */
  shipping: number | null;
  total: number;
  /** Lines that block checkout (unavailable or removed products). */
  hasUnavailable: boolean;
};

export type ShippingMethod = { id: string; label: string; fee: number; eta: string };
export type PaymentMethod = { id: string; label: string; description: string };

export type CheckoutField = keyof DeliveryAddress | "shippingMethod" | "paymentMethod" | "terms" | "note";
export type CheckoutState = AuthFormState<CheckoutField, Record<string, string>> & {
  /** Set when the order was placed. */
  orderNumber?: string;
  /** Online payment: where to send the customer (Laravel payment gateway). */
  paymentUrl?: string;
};
