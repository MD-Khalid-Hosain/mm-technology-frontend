import Link from "next/link";
import { formatBdt } from "@/lib/format";
import type { OrderStatus, OrderSummary, PaymentStatus } from "@/types/account";

const statusStyle: Record<OrderStatus, { label: string; className: string }> = {
  pending: { label: "Pending", className: "bg-brand-gold/15 text-[#8a6400]" },
  processing: { label: "Processing", className: "bg-primary/10 text-primary" },
  shipped: { label: "Shipped", className: "bg-primary/10 text-primary" },
  delivered: { label: "Delivered", className: "bg-success/10 text-success" },
  cancelled: { label: "Cancelled", className: "bg-danger/10 text-danger" },
};

/** Customer-facing payment status labels. */
export const paymentLabel: Record<PaymentStatus, string> = {
  unpaid: "Unpaid",
  partial: "Partially paid",
  paid: "Paid",
  refunded: "Refunded",
};

/** Order status pill (order list and order page). */
export function OrderStatusPill({ status }: { status: OrderStatus }) {
  const style = statusStyle[status];
  return <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${style.className}`}>{style.label}</span>;
}

export const accountOrderHref = (number: string) => `/user/orders/${encodeURIComponent(number)}`;

const columns = ["Order", "Date", "Amount", "Payment", "Status", "Action"];

/** Order list for My Profile (recent) and Order History; scrolls sideways on small screens. */
export function OrdersTable({ orders, emptyText = "No orders found." }: { orders: OrderSummary[]; emptyText?: string }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] border-collapse text-sm">
        <thead>
          <tr className="border-b border-border bg-background/60 text-left">
            {columns.map((column) => (
              <th
                key={column}
                scope="col"
                className={`px-5 py-3 text-xs font-semibold uppercase tracking-wider text-muted sm:px-6 ${
                  column === "Action" ? "text-right" : ""
                }`}
              >
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {orders.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="px-6 py-10 text-center text-muted">
                {emptyText}
              </td>
            </tr>
          ) : (
            orders.map((order) => {
              return (
                <tr key={order.id} className="border-b border-border last:border-0">
                  <td className="px-5 py-3.5 font-semibold text-foreground sm:px-6">
                    <Link href={accountOrderHref(order.number)} className="hover:text-primary hover:underline">
                      #{order.number}
                    </Link>
                  </td>
                  <td className="px-5 py-3.5 text-muted sm:px-6">
                    {new Date(order.placedAt).toLocaleDateString("en-GB", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                      timeZone: "Asia/Dhaka",
                    })}
                  </td>
                  <td className="px-5 py-3.5 font-semibold sm:px-6">{formatBdt(order.total)}</td>
                  <td className="px-5 py-3.5 sm:px-6">{paymentLabel[order.paymentStatus]}</td>
                  <td className="px-5 py-3.5 sm:px-6">
                    <OrderStatusPill status={order.status} />
                  </td>
                  <td className="px-5 py-3.5 text-right sm:px-6">
                    <Link
                      href={accountOrderHref(order.number)}
                      className="text-sm font-semibold text-primary hover:underline"
                      aria-label={`View order ${order.number}`}
                    >
                      View
                    </Link>
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}
