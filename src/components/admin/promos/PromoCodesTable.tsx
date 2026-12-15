"use client";

import { useTransition } from "react";
import Link from "next/link";
import { Pencil, Power, PowerOff, SearchX, TicketPercent, Trash2 } from "lucide-react";
import { deletePromoAction, setPromoActiveAction } from "@/app/admin/(panel)/promo-codes/actions";
import { ActionMenu } from "@/components/admin/ui/ActionMenu";
import { AdminEmptyState } from "@/components/admin/ui/AdminEmptyState";
import { PromoStatusBadge } from "@/components/admin/ui/Badge";
import { ButtonLink } from "@/components/admin/ui/Button";
import { useConfirm } from "@/components/admin/ui/ConfirmDialog";
import { DataTable, type Column } from "@/components/admin/ui/DataTable";
import { TablePagination } from "@/components/admin/ui/TablePagination";
import { TableToolbar } from "@/components/admin/ui/TableToolbar";
import { useToast } from "@/components/admin/ui/Toast";
import { useUrlParams } from "@/components/admin/ui/use-url-params";
import { cx } from "@/components/admin/ui/cx";
import { describeDiscount } from "@/lib/admin-promo-form";
import { formatBdt } from "@/lib/format";
import type { AdminPromoCode, PromoStatusCounts, PromoStatusFilter } from "@/types/admin-promo";

const dateFormat = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Dhaka" });

export const promoHref = (row: Pick<AdminPromoCode, "id">) => `/admin/promo-codes/${encodeURIComponent(row.id)}/edit`;

function validity(row: AdminPromoCode): { main: string; sub?: string } {
  const start = row.startsAt ? dateFormat.format(new Date(row.startsAt)) : null;
  const end = row.endsAt ? dateFormat.format(new Date(row.endsAt)) : null;
  if (start && end) return { main: `${start} –`, sub: end };
  if (end) return { main: `Until ${end}` };
  if (start) return { main: `From ${start}`, sub: "No end date" };
  return { main: "Always", sub: "No end date" };
}

const columns: Column<AdminPromoCode>[] = [
  {
    id: "code",
    header: "Code",
    sortKey: "code",
    className: "min-w-56",
    cell: (row) => (
      <div className="min-w-0">
        <Link href={promoHref(row)} className="font-mono text-sm font-bold tracking-wide text-foreground hover:text-primary hover:underline">
          {row.code}
        </Link>
        <p className="mt-0.5 text-xs text-muted">{row.label}</p>
      </div>
    ),
  },
  {
    id: "discount",
    header: "Discount",
    cell: (row) => (
      <div className="whitespace-nowrap">
        <p className="font-semibold">{describeDiscount(row)}</p>
        <p className="mt-0.5 text-xs text-muted">{row.minSubtotal > 0 ? `Orders over ${formatBdt(row.minSubtotal)}` : "Any order"}</p>
      </div>
    ),
  },
  {
    id: "dates",
    header: "Valid",
    cell: (row) => {
      const { main, sub } = validity(row);
      return (
        <div className="whitespace-nowrap">
          <p>{main}</p>
          {sub ? <p className="mt-0.5 text-xs text-muted">{sub}</p> : null}
        </div>
      );
    },
  },
  {
    id: "used",
    header: "Used",
    sortKey: "used",
    align: "right",
    cell: (row) => (
      <div className="whitespace-nowrap">
        <p className={cx("tabular-nums", row.usedCount ? "font-semibold" : "text-muted")}>
          {row.usedCount}
          {row.usageLimit !== null ? <span className="font-normal text-muted"> / {row.usageLimit}</span> : null}
        </p>
        {row.discountGiven > 0 ? <p className="mt-0.5 text-xs text-muted">{formatBdt(row.discountGiven)} off given</p> : null}
      </div>
    ),
  },
  { id: "status", header: "Status", cell: (row) => <PromoStatusBadge status={row.status} /> },
];

const TABS: { value: "" | PromoStatusFilter; label: string; key: keyof PromoStatusCounts }[] = [
  { value: "", label: "All", key: "all" },
  { value: "active", label: "Active", key: "active" },
  { value: "scheduled", label: "Scheduled", key: "scheduled" },
  { value: "ended", label: "Ended", key: "ended" },
  { value: "off", label: "Off", key: "off" },
];

function StatusTabs({ status, counts }: { status: string; counts: PromoStatusCounts }) {
  const { setParams, pending } = useUrlParams();
  return (
    <div className="overflow-x-auto border-b border-border" aria-busy={pending || undefined}>
      <div role="group" aria-label="Filter by status" className="flex min-w-max gap-1 px-3 sm:px-4">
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

/** Row menu: edit, turn on / off, delete (only codes no order has used). */
function RowActions({ row }: { row: AdminPromoCode }) {
  const toast = useToast();
  const confirm = useConfirm();
  const [, startTransition] = useTransition();

  const toggle = () =>
    startTransition(async () => {
      const result = await setPromoActiveAction(row.id, !row.isActive);
      if (result.ok) toast.success(result.message, row.code);
      else toast.error("Could not save", result.message);
    });

  const remove = async () => {
    const ok = await confirm({
      title: "Delete this promo code?",
      description: `${row.code} will stop working at checkout. This can't be undone.`,
      confirmLabel: "Delete",
      danger: true,
    });
    if (!ok) return;
    startTransition(async () => {
      const result = await deletePromoAction(row.id);
      if (result.ok) toast.success(result.message, row.code);
      else toast.error("Could not delete", result.message);
    });
  };

  return (
    <ActionMenu
      label={`Actions for ${row.code}`}
      items={[
        { label: "Edit", icon: Pencil, href: promoHref(row) },
        row.isActive ? { label: "Turn off", icon: PowerOff, onSelect: toggle } : { label: "Turn on", icon: Power, onSelect: toggle },
        { label: row.orderCount > 0 ? "Delete (used on orders)" : "Delete", icon: Trash2, danger: true, disabled: row.orderCount > 0, onSelect: remove },
      ]}
    />
  );
}

/** Promo codes list body: status tabs, toolbar, table and pagination. */
export function PromoCodesTable({
  rows,
  meta,
  status,
  filtered,
}: {
  rows: AdminPromoCode[];
  meta: { total: number; page: number; perPage: number; statusCounts: PromoStatusCounts };
  status: string;
  /** A search is active (changes the empty state). */
  filtered: boolean;
}) {
  return (
    <div>
      <StatusTabs status={status} counts={meta.statusCounts} />
      <TableToolbar searchPlaceholder="Search code or description…" />
      <DataTable
        caption="Promo codes"
        columns={columns}
        rows={rows}
        getRowId={(row) => row.id}
        getRowLabel={(row) => row.code}
        rowActions={(row) => <RowActions row={row} />}
        empty={
          filtered || status ? (
            <AdminEmptyState icon={SearchX} title="No promo codes match" description="Try a different search or status." />
          ) : (
            <AdminEmptyState
              icon={TicketPercent}
              title="No promo codes yet"
              description="Add a code customers can enter at checkout for money off."
              action={<ButtonLink href="/admin/promo-codes/new">Add Promo Code</ButtonLink>}
            />
          )
        }
      />
      {meta.total > 0 ? <TablePagination total={meta.total} page={meta.page} perPage={meta.perPage} /> : null}
    </div>
  );
}
