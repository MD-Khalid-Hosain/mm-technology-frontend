"use client";

import { useTransition } from "react";
import Link from "next/link";
import { Package, Pencil, Plus, SearchX, Tag, Trash2 } from "lucide-react";
import { deleteBrand } from "@/app/admin/(panel)/brands/actions";
import { ActionMenu } from "@/components/admin/ui/ActionMenu";
import { AdminEmptyState } from "@/components/admin/ui/AdminEmptyState";
import { Button } from "@/components/admin/ui/Button";
import { useConfirm } from "@/components/admin/ui/ConfirmDialog";
import { DataTable, type Column } from "@/components/admin/ui/DataTable";
import { TablePagination } from "@/components/admin/ui/TablePagination";
import { TableToolbar } from "@/components/admin/ui/TableToolbar";
import { useToast } from "@/components/admin/ui/Toast";
import type { AdminBrand } from "@/types/admin-catalog";
import { useBrandDialog } from "./BrandDialog";

const dateFormat = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Dhaka" });

/** Brand list: search, sort, pagination; add / edit in a dialog. */
export function BrandsTable({
  rows,
  meta,
  filtered,
}: {
  rows: AdminBrand[];
  meta: { total: number; page: number; perPage: number };
  filtered: boolean;
}) {
  const toast = useToast();
  const confirm = useConfirm();
  const openDialog = useBrandDialog();
  const [pending, startTransition] = useTransition();

  const remove = async (brand: AdminBrand) => {
    if (brand.productCount > 0) {
      toast.error(
        "Can't delete yet",
        `${brand.productCount} ${brand.productCount === 1 ? "product uses" : "products use"} ${brand.name}. Move them to another brand first.`,
      );
      return;
    }
    const ok = await confirm({
      title: "Delete this brand?",
      description: `“${brand.name}” will be removed from the brand list. This can't be undone.`,
      confirmLabel: "Delete",
      danger: true,
    });
    if (!ok) return;
    startTransition(async () => {
      const result = await deleteBrand(brand.id);
      if (result.ok) toast.success(result.message, brand.name);
      else toast.error("Could not delete", result.message);
    });
  };

  const columns: Column<AdminBrand>[] = [
    {
      id: "name",
      header: "Brand",
      sortKey: "name",
      className: "min-w-56",
      cell: (row) => (
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-primary/10 text-sm font-bold text-primary" aria-hidden>
            {row.name.slice(0, 1).toUpperCase()}
          </span>
          <div className="min-w-0">
            <button type="button" onClick={() => openDialog(row)} className="text-left font-medium text-foreground hover:text-primary hover:underline">
              {row.name}
            </button>
            <p className="text-xs text-muted">?brand={row.slug}</p>
          </div>
        </div>
      ),
    },
    {
      id: "products",
      header: "Products",
      sortKey: "products",
      align: "right",
      cell: (row) =>
        row.productCount ? (
          <Link href={`/admin/products?brand=${encodeURIComponent(row.id)}`} className="font-medium tabular-nums text-primary hover:underline">
            {row.productCount}
          </Link>
        ) : (
          <span className="tabular-nums text-muted">0</span>
        ),
    },
    {
      id: "updated",
      header: "Updated",
      hideOnMobile: true,
      cell: (row) => <span className="whitespace-nowrap text-muted">{dateFormat.format(new Date(row.updatedAt))}</span>,
    },
  ];

  return (
    <div aria-busy={pending || undefined} className={pending ? "opacity-70 transition-opacity" : undefined}>
      <TableToolbar searchPlaceholder="Search brands…" />
      <DataTable
        caption="Brands"
        columns={columns}
        rows={rows}
        getRowId={(row) => row.id}
        getRowLabel={(row) => row.name}
        rowActions={(row) => (
          <ActionMenu
            label={`Actions for ${row.name}`}
            items={[
              { label: "Edit", icon: Pencil, onSelect: () => openDialog(row) },
              { label: "View products", icon: Package, href: `/admin/products?brand=${encodeURIComponent(row.id)}`, disabled: row.productCount === 0 },
              { label: "Delete", icon: Trash2, danger: true, onSelect: () => remove(row) },
            ]}
          />
        )}
        empty={
          filtered ? (
            <AdminEmptyState icon={SearchX} title="No brands match" description="Try a different search." />
          ) : (
            <AdminEmptyState
              icon={Tag}
              title="No brands yet"
              description="Add the brands you sell so products can be filtered by brand."
              action={
                <Button icon={Plus} onClick={() => openDialog()}>
                  Add Brand
                </Button>
              }
            />
          )
        }
      />
      {meta.total > 0 ? <TablePagination total={meta.total} page={meta.page} perPage={meta.perPage} /> : null}
    </div>
  );
}
