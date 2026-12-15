import type { ReactNode } from "react";
import type { OrderStatus, PaymentStatus } from "@/types/account";
import type { CustomerStatus } from "@/types/admin-customer";
import type { PromoStatus } from "@/types/admin-promo";
import type { StockStatus } from "@/types/product";
import { cx } from "./cx";

export type BadgeTone = "neutral" | "primary" | "navy" | "success" | "warning" | "danger" | "orange";

const tones: Record<BadgeTone, string> = {
  neutral: "bg-background text-muted ring-border",
  primary: "bg-primary/10 text-primary ring-primary/20",
  navy: "bg-navy/10 text-navy ring-navy/20",
  success: "bg-success/10 text-success ring-success/20",
  // Dark gold text: plain gold on a light tint fails contrast.
  warning: "bg-brand-gold/15 text-[#8a6400] ring-brand-gold/30",
  danger: "bg-danger/10 text-danger ring-danger/20",
  orange: "bg-brand-orange/10 text-brand-orange-strong ring-brand-orange/25",
};

const dots: Record<BadgeTone, string> = {
  neutral: "bg-muted",
  primary: "bg-primary",
  navy: "bg-navy",
  success: "bg-success",
  warning: "bg-brand-gold",
  danger: "bg-danger",
  orange: "bg-brand-orange",
};

export function Badge({
  tone = "neutral",
  dot = false,
  className,
  children,
}: {
  tone?: BadgeTone;
  /** Leading status dot. */
  dot?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset",
        tones[tone],
        className,
      )}
    >
      {dot ? <span className={cx("h-1.5 w-1.5 rounded-full", dots[tone])} aria-hidden /> : null}
      {children}
    </span>
  );
}

const orderStatus: Record<OrderStatus, { label: string; tone: BadgeTone }> = {
  pending: { label: "Pending", tone: "warning" },
  processing: { label: "Processing", tone: "primary" },
  shipped: { label: "Shipped", tone: "navy" },
  delivered: { label: "Delivered", tone: "success" },
  cancelled: { label: "Cancelled", tone: "danger" },
};

const paymentStatus: Record<PaymentStatus, { label: string; tone: BadgeTone }> = {
  unpaid: { label: "Unpaid", tone: "danger" },
  partial: { label: "Partially Paid", tone: "warning" },
  paid: { label: "Paid", tone: "success" },
  refunded: { label: "Refunded", tone: "neutral" },
};

const stockStatus: Record<StockStatus, { label: string; tone: BadgeTone }> = {
  in_stock: { label: "In Stock", tone: "success" },
  out_of_stock: { label: "Out of Stock", tone: "danger" },
  pre_order: { label: "Pre-order", tone: "orange" },
  upcoming: { label: "Upcoming", tone: "primary" },
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const { label, tone } = orderStatus[status];
  return <Badge tone={tone} dot>{label}</Badge>;
}

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  const { label, tone } = paymentStatus[status];
  return <Badge tone={tone}>{label}</Badge>;
}

export function StockBadge({ status }: { status: StockStatus }) {
  const { label, tone } = stockStatus[status];
  return <Badge tone={tone} dot>{label}</Badge>;
}

export const stockStatusOptions = Object.entries(stockStatus).map(([value, { label }]) => ({ value, label }));

export const orderStatusOptions = Object.entries(orderStatus).map(([value, { label }]) => ({ value, label }));
export const paymentStatusOptions = Object.entries(paymentStatus).map(([value, { label }]) => ({ value, label }));
export const orderStatusLabel = (status: OrderStatus) => orderStatus[status].label;
export const paymentStatusLabel = (status: PaymentStatus) => paymentStatus[status].label;

const customerStatus: Record<CustomerStatus, { label: string; tone: BadgeTone }> = {
  active: { label: "Active", tone: "success" },
  blocked: { label: "Blocked", tone: "danger" },
};

export function CustomerStatusBadge({ status }: { status: CustomerStatus }) {
  const { label, tone } = customerStatus[status];
  return <Badge tone={tone} dot>{label}</Badge>;
}

const promoStatus: Record<PromoStatus, { label: string; tone: BadgeTone }> = {
  active: { label: "Active", tone: "success" },
  scheduled: { label: "Scheduled", tone: "primary" },
  expired: { label: "Expired", tone: "neutral" },
  used_up: { label: "Used up", tone: "warning" },
  off: { label: "Off", tone: "neutral" },
};

export function PromoStatusBadge({ status }: { status: PromoStatus }) {
  const { label, tone } = promoStatus[status];
  return <Badge tone={tone} dot>{label}</Badge>;
}
