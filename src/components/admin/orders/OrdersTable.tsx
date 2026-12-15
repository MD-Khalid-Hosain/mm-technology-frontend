"use client";

import Link from "next/link";
import { ClipboardList, Eye, PackageCheck, Phone, Printer, SearchX } from "lucide-react";
import { ActionMenu } from "@/components/admin/ui/ActionMenu";
import { Button } from "@/components/admin/ui/Button";
import { AdminEmptyState } from "@/components/admin/ui/AdminEmptyState";
import { OrderStatusBadge, PaymentStatusBadge, paymentStatusOptions } from "@/components/admin/ui/Badge";
import { DataTable, type Column } from "@/components/admin/ui/DataTable";
import { TablePagination } from "@/components/admin/ui/TablePagination";
import { TableToolbar } from "@/components/admin/ui/TableToolbar";
import { useUrlParams } from "@/components/admin/ui/use-url-params";
import { cx } from "@/components/admin/ui/cx";
import { formatBdt } from "@/lib/format";
import { adminPrintHref, MAX_PRINT_ORDERS } from "@/lib/invoice";
import type { OrderStatus } from "@/types/account";
import type { AdminOrderListItem, OrderStatusCounts } from "@/types/admin-order";

const dateFormat = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Dhaka" });
const timeFormat = new Intl.DateTimeFormat("en-GB", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Asia/Dhaka" });

const orderHref = (row: AdminOrderListItem) => `/admin/orders/${encodeURIComponent(row.number)}`;

const columns: Column<AdminOrderListItem>[] = [
  {
    id: "order",
    header: "Order",
    sortKey: "placed",
    cell: (row) => (
      <div className="whitespace-nowrap">
        <Link href={orderHref(row)} className="font-semibold text-foreground hover:text-primary hover:underline">
          {row.number}
        </Link>
        <p className="mt-0.5 text-xs text-muted">
          {dateFormat.format(new Date(row.placedAt))}, {timeFormat.format(new Date(row.placedAt))}
        </p>
      </div>
    ),
  },
  {
    id: "customer",
    header: "Customer",
    className: "min-w-48",
    cell: (row) => (
      <div>
        <p className="font-medium">{row.customerName}</p>
        <a href={`tel:${row.customerPhone}`} className="mt-0.5 inline-flex items-center gap-1 text-xs text-muted hover:text-primary">
          <Phone className="h-3 w-3" strokeWidth={2.25} aria-hidden />
          {row.customerPhone}
        </a>
      </div>
    ),
  },
  {
    id: "items",
    header: "Items",
    align: "center",
    cell: (row) => <span className="text-muted">{row.itemCount}</span>,
  },
  {
    id: "total",
    header: "Total",
    sortKey: "total",
    align: "right",
    cell: (row) => <span className="whitespace-nowrap font-semibold">{formatBdt(row.total)}</span>,
  },
  {
    id: "payment",
    header: "Payment",
    cell: (row) => (
      <div>
        <PaymentStatusBadge status={row.paymentStatus} />
        <p className="mt-1 whitespace-nowrap text-xs text-muted">{row.paymentMethod}</p>
      </div>
    ),
  },
  { id: "status", header: "Status", cell: (row) => <OrderStatusBadge status={row.status} /> },
];

const TABS: { value: "" | OrderStatus; label: string; key: keyof OrderStatusCounts }[] = [
  { value: "", label: "All", key: "all" },
  { value: "pending", label: "Pending", key: "pending" },
  { value: "processing", label: "Processing", key: "processing" },
  { value: "shipped", label: "Shipped", key: "shipped" },
  { value: "delivered", label: "Delivered", key: "delivered" },
  { value: "cancelled", label: "Cancelled", key: "cancelled" },
];

/** Status filter as tabs with counts; pending stands out because it needs action. */
function StatusTabs({ status, counts }: { status: string; counts: OrderStatusCounts }) {
  const { setParams, pending } = useUrlParams();
  return (
    <div className="overflow-x-auto border-b border-border" aria-busy={pending || undefined}>
      <div role="group" aria-label="Filter by order status" className="flex min-w-max gap-1 px-3 sm:px-4">
        {TABS.map((tab) => {
          const active = status === tab.value;
          const count = counts[tab.key];
          return (
            <button
              key={tab.key}
              type="button"
              aria-pressed={active}
              onClick={() => setParams({ status: tab.value || null })}
              className={cx(
                "-mb-px flex items-center gap-2 border-b-2 px-3 py-3 text-sm font-medium transition-colors",
                active ? "border-primary text-primary" : "border-transparent text-muted hover:text-foreground",
              )}
            >
              {tab.label}
              <span
                className={cx(
                  "min-w-6 rounded-full px-1.5 py-0.5 text-center text-xs font-semibold tabular-nums",
                  tab.key === "pending" && count > 0
                    ? "bg-brand-gold/20 text-[#8a6400]"
                    : active
                      ? "bg-primary/10 text-primary"
                      : "bg-background text-muted",
                )}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Orders list body: status tabs, toolbar, table and pagination. */
export function OrdersTable({
  rows,
  meta,
  status,
  filtered,
}: {
  rows: AdminOrderListItem[];
  meta: { total: number; page: number; perPage: number; statusCounts: OrderStatusCounts };
  status: string;
  /** Search, payment or period filter is active (changes the empty state). */
  filtered: boolean;
}) {
  return (
    <div>
      <StatusTabs status={status} counts={meta.statusCounts} />
      <TableToolbar
        searchPlaceholder="Search order number, name or phone…"
        filters={[
          { param: "payment_status", label: "Payments", options: paymentStatusOptions },
          {
            param: "period",
            label: "Time",
            options: [
              { value: "today", label: "Today" },
              { value: "7d", label: "Last 7 days" },
              { value: "30d", label: "Last 30 days" },
            ],
          },
        ]}
      />
      <DataTable
        caption="Orders"
        columns={columns}
        rows={rows}
        getRowId={(row) => row.id}
        getRowLabel={(row) => `order ${row.number}`}
        selectable
        bulkActions={(ids) => {
          const numbers = rows.filter((row) => ids.includes(row.id)).map((row) => row.number);
          const tooMany = numbers.length > MAX_PRINT_ORDERS;
          const open = (doc: "invoice" | "packing") => window.open(adminPrintHref(numbers, doc), "_blank", "noopener");
          return (
            <>
              <Button size="sm" variant="secondary" icon={Printer} disabled={tooMany} onClick={() => open("invoice")}>
                Print invoices
              </Button>
              <Button size="sm" variant="secondary" icon={PackageCheck} disabled={tooMany} onClick={() => open("packing")}>
                Print packing slips
              </Button>
              {tooMany ? <span className="text-xs font-medium text-danger">Choose {MAX_PRINT_ORDERS} or fewer to print.</span> : null}
            </>
          );
        }}
        rowActions={(row) => (
          <ActionMenu
            label={`Actions for order ${row.number}`}
            items={[
              { label: "View order", icon: Eye, href: orderHref(row) },
              { label: "Print invoice", icon: Printer, href: adminPrintHref([row.number]), external: true },
              { label: "Packing slip", icon: PackageCheck, href: adminPrintHref([row.number], "packing"), external: true },
              { label: `Call ${row.customerPhone}`, icon: Phone, onSelect: () => window.location.assign(`tel:${row.customerPhone}`) },
            ]}
          />
        )}
        empty={
          filtered || status ? (
            <AdminEmptyState icon={SearchX} title="No orders match" description="Try a different search, status or time." />
          ) : (
            <AdminEmptyState
              icon={ClipboardList}
              title="No orders yet"
              description="Orders customers place in the store appear here."
            />
          )
        }
      />
      {meta.total > 0 ? <TablePagination total={meta.total} page={meta.page} perPage={meta.perPage} /> : null}
    </div>
  );
}
