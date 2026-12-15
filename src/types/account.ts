import type { AuthFormState, Customer } from "@/types/auth";

/** The signed-in customer plus the counters shown in the header menu. */
export type AccountSession = {
  customer: Customer;
  rewardPoints: number;
  unreadNotifications: number;
};

/** One line of the reward points ledger (GET /api/account/reward-points). */
export type RewardPointEntry = {
  id: string;
  /** Positive = earned, negative = spent. */
  points: number;
  /** e.g. "Earned on order #MM-100245". */
  reason: string;
  /** ISO date-time. */
  createdAt: string;
};

export type RewardPointHistory = {
  balance: number;
  /** Newest first. */
  entries: RewardPointEntry[];
};

export type DeliveryAddress = {
  name: string;
  phone: string;
  /** District or city, e.g. "Dhaka". */
  district: string;
  /** Area / thana, e.g. "Mirpur". */
  area: string;
  /** House, road, block… */
  address: string;
};

export type OrderStatus = "pending" | "processing" | "shipped" | "delivered" | "cancelled";
export type PaymentStatus = "unpaid" | "partial" | "paid" | "refunded";

export type OrderSummary = {
  id: string;
  /** Customer-facing number, e.g. "MM-100245". */
  number: string;
  /** ISO date-time. */
  placedAt: string;
  total: number;
  paymentStatus: PaymentStatus;
  status: OrderStatus;
};

/** Everything the My Profile page shows. */
export type AccountOverview = AccountSession & {
  address: DeliveryAddress | null;
  recentOrders: OrderSummary[];
};

export type SavedBuildItem = {
  component: string;
  productId: string;
  name: string;
  price: number;
};

export type SavedBuild = {
  id: string;
  /** ISO date-time. */
  createdAt: string;
  total: number;
  items: SavedBuildItem[];
};

/** "Success" message after a form saves (no redirect). */
type WithSuccess<State> = State & { success?: string };

export type ProfileField = "name" | "email";
export type ProfileState = AuthFormState<ProfileField, { name: string; email: string }>;

export type AddressField = keyof DeliveryAddress;
export type AddressState = AuthFormState<AddressField, DeliveryAddress>;

export type PasswordField = "currentPassword" | "password" | "passwordConfirmation";
export type PasswordState = WithSuccess<AuthFormState<PasswordField, Record<string, never>>>;

export type OrderLine = {
  productId: string;
  slug: string;
  name: string;
  image: string;
  price: number;
  quantity: number;
  lineTotal: number;
  /** SKU and warranty as they were when the order was placed (B10.8); null when the product had none. */
  sku?: string | null;
  warranty?: string | null;
};

/** One placed order (checkout confirmation, account order page, invoice). */
export type OrderDetail = OrderSummary & {
  lines: OrderLine[];
  subtotal: number;
  discount: number;
  shipping: number;
  /** Taka received so far (B10.8): the total once paid, successful payments while partly paid, else 0. */
  amountPaid?: number;
  shippingMethod: string;
  paymentMethod: string;
  address: DeliveryAddress;
  note?: string;
};
