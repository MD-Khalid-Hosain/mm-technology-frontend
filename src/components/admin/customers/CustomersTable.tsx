"use client";

import Link from "next/link";
import { Eye, Phone, SearchX, ShoppingBag, Users } from "lucide-react";
import { ActionMenu, type ActionMenuItem } from "@/components/admin/ui/ActionMenu";
import { AdminEmptyState } from "@/components/admin/ui/AdminEmptyState";
import { CustomerStatusBadge } from "@/components/admin/ui/Badge";
import { DataTable, type Column } from "@/components/admin/ui/DataTable";
import { TablePagination } from "@/components/admin/ui/TablePagination";
import { TableToolbar } from "@/components/admin/ui/TableToolbar";
import { useUrlParams } from "@/components/admin/ui/use-url-params";
import { cx } from "@/components/admin/ui/cx";
import { formatBdt } from "@/lib/format";
import type { AdminCustomerListItem, CustomerStatus, CustomerStatusCounts } from "@/types/admin-customer";

const dateFormat = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Dhaka" });

const customerHref = (row: AdminCustomerListItem) => `/admin/customers/${encodeURIComponent(row.id)}`;

const columns: Column<AdminCustomerListItem>[] = [
  {
    id: "customer",
    header: "Customer",
    sortKey: "name",
    className: "min-w-52",
    cell: (row) => (
      <div className="min-w-0">
        <Link href={customerHref(row)} className="font-semibold text-foreground hover:text-primary hover:underline">
          {row.name}
        </Link>
        {row.email ? <p className="mt-0.5 break-all text-xs text-muted">{row.email}</p> : null}
      </div>
    ),
  },
  {
    id: "phone",
    header: "Phone",
    cell: (row) =>
      row.phone ? (
        <a href={`tel:${row.phone}`} className="inline-flex items-center gap-1 whitespace-nowrap text-foreground/85 hover:text-primary">
          <Phone className="h-3 w-3 text-muted" strokeWidth={2.25} aria-hidden />
          {row.phone}
        </a>
      ) : (
        <span className="text-muted">—</span>
      ),
  },
  {
    id: "orders",
    header: "Orders",
    sortKey: "orders",
    align: "center",
    cell: (row) => <span className={row.orderCount ? "font-medium" : "text-muted"}>{row.orderCount}</span>,
  },
  {
    id: "spent",
    header: "Spent",
    sortKey: "spent",
    align: "right",
    cell: (row) => <span className="whitespace-nowrap font-semibold">{formatBdt(row.totalSpent)}</span>,
  },
  {
    id: "joined",
    header: "Joined",
    sortKey: "joined",
    cell: (row) => (
      <div className="whitespace-nowrap">
        <p>{dateFormat.format(new Date(row.joinedAt))}</p>
        <p className="mt-0.5 text-xs text-muted">
          {row.lastOrderAt ? `Last order ${dateFormat.format(new Date(row.lastOrderAt))}` : "No orders yet"}
        </p>
      </div>
    ),
  },
  { id: "status", header: "Status", cell: (row) => <CustomerStatusBadge status={row.status} /> },
];

const TABS: { value: "" | CustomerStatus; label: string; key: keyof CustomerStatusCounts }[] = [
  { value: "", label: "All", key: "all" },
  { value: "active", label: "Active", key: "active" },
  { value: "blocked", label: "Blocked", key: "blocked" },
];

function StatusTabs({ status, counts }: { status: string; counts: CustomerStatusCounts }) {
  const { setParams, pending } = useUrlParams();
  return (
    <div className="overflow-x-auto border-b border-border" aria-busy={pending || undefined}>
      <div role="group" aria-label="Filter by account status" className="flex min-w-max gap-1 px-3 sm:px-4">
        {TABS.map((tab) => {
          const active = status === tab.value;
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
                  active ? "bg-primary/10 text-primary" : "bg-background text-muted",
                )}
              >
                {counts[tab.key]}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Customers list body: status tabs, toolbar, table and pagination. */
export function CustomersTable({
  rows,
  meta,
  status,
  filtered,
}: {
  rows: AdminCustomerListItem[];
  meta: { total: number; page: number; perPage: number; statusCounts: CustomerStatusCounts };
  status: string;
  /** Search or joined filter is active (changes the empty state). */
  filtered: boolean;
}) {
  return (
    <div>
      <StatusTabs status={status} counts={meta.statusCounts} />
      <TableToolbar
        searchPlaceholder="Search name, phone or email…"
        filters={[
          {
            param: "period",
            label: "Joined",
            options: [
              { value: "today", label: "Joined today" },
              { value: "7d", label: "Joined in the last 7 days" },
              { value: "30d", label: "Joined in the last 30 days" },
            ],
          },
        ]}
      />
      <DataTable
        caption="Customers"
        columns={columns}
        rows={rows}
        getRowId={(row) => row.id}
        rowActions={(row) => {
          const items: ActionMenuItem[] = [{ label: "View customer", icon: Eye, href: customerHref(row) }];
          if (row.phone) {
            const phone = row.phone;
            items.push(
              { label: "See their orders", icon: ShoppingBag, href: `/admin/orders?q=${encodeURIComponent(phone)}` },
              { label: `Call ${phone}`, icon: Phone, onSelect: () => window.location.assign(`tel:${phone}`) },
            );
          }
          return <ActionMenu label={`Actions for ${row.name}`} items={items} />;
        }}
        empty={
          filtered || status ? (
            <AdminEmptyState icon={SearchX} title="No customers match" description="Try a different search, status or joined date." />
          ) : (
            <AdminEmptyState icon={Users} title="No customers yet" description="People who create an account in the store appear here." />
          )
        }
      />
      {meta.total > 0 ? <TablePagination total={meta.total} page={meta.page} perPage={meta.perPage} /> : null}
    </div>
  );
}
