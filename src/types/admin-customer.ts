import type { DeliveryAddress, OrderStatus, PaymentStatus } from "@/types/account";

export type CustomerStatus = "active" | "blocked";

export type AdminCustomerQuery = {
  /** Name, phone or email. */
  q: string;
  /** "" = everyone. */
  status: string;
  /** Joined: "" | "today" | "7d" | "30d" (Asia/Dhaka days). */
  period: string;
  /** joined | -joined | name | -name | orders | -orders | spent | -spent ("" = -joined, newest first). */
  sort: string;
  page: number;
  perPage: number;
};

/** One row of the admin customers list. */
export type AdminCustomerListItem = {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  /** Every order the account placed, cancelled ones included. */
  orderCount: number;
  /** Total of the orders that were not cancelled. */
  totalSpent: number;
  /** ISO date-time the account was created. */
  joinedAt: string;
  /** ISO date-time of the latest order; null when none. */
  lastOrderAt: string | null;
  status: CustomerStatus;
};

/** Customers per status for the tabs above the list (search and period applied). */
export type CustomerStatusCounts = Record<CustomerStatus | "all", number>;

export type AdminCustomerList = {
  data: AdminCustomerListItem[];
  meta: { total: number; page: number; perPage: number; pageCount: number; statusCounts: CustomerStatusCounts };
};

/** One of the customer's orders on their admin page. */
export type AdminCustomerOrder = {
  number: string;
  placedAt: string;
  /** Units ordered. */
  itemCount: number;
  total: number;
  paymentStatus: PaymentStatus;
  status: OrderStatus;
};

export type AdminRewardEntry = {
  id: string;
  /** Positive = earned or returned, negative = used. */
  points: number;
  reason: string;
  createdAt: string;
};

export type AdminCustomer = {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  joinedAt: string;
  status: CustomerStatus;
  /** Why and when the account was blocked; null while active. */
  block: { reason: string; by: string; at: string } | null;
  /** Saved default delivery address. */
  address: DeliveryAddress | null;
  stats: {
    orderCount: number;
    totalSpent: number;
    /** totalSpent ÷ orders that were not cancelled (0 when none). */
    averageOrder: number;
    lastOrderAt: string | null;
  };
  /** Current balance. */
  rewardPoints: number;
  /** Latest 10, newest first. */
  recentOrders: AdminCustomerOrder[];
  /** Latest 10, newest first. */
  rewardHistory: AdminRewardEntry[];
};

/** Result of blocking or unblocking. */
export type CustomerActionResult = { ok: true; message: string } | { ok: false; message: string; field?: "reason" };
