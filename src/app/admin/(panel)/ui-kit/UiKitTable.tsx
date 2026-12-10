"use client";

import { ProductImage } from "@/components/product/ProductImage";
import { Copy, Eye, PackageSearch, Pencil, Trash2 } from "lucide-react";
import { formatBdt } from "@/lib/format";
import { ActionMenu } from "@/components/admin/ui/ActionMenu";
import { AdminEmptyState } from "@/components/admin/ui/AdminEmptyState";
import { StockBadge, stockStatusOptions } from "@/components/admin/ui/Badge";
import { Button } from "@/components/admin/ui/Button";
import { useConfirm } from "@/components/admin/ui/ConfirmDialog";
import { DataTable, type Column } from "@/components/admin/ui/DataTable";
import { TablePagination } from "@/components/admin/ui/TablePagination";
import { TableToolbar } from "@/components/admin/ui/TableToolbar";
import { useToast } from "@/components/admin/ui/Toast";
import type { SelectOption } from "@/components/admin/ui/fields";
import type { DemoProductRow } from "./demo-data";

const columns: Column<DemoProductRow>[] = [
  {
    id: "product",
    header: "Product",
    sortKey: "name",
    className: "min-w-72",
    cell: (row) => (
      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-border bg-white">
          <ProductImage src={row.image} alt="" width={40} height={40} className="h-9 w-9 object-contain" />
        </span>
        <div className="min-w-0">
          <p className="line-clamp-2 font-medium leading-snug text-foreground">{row.name}</p>
          <p className="mt-0.5 text-xs text-muted">SKU: {row.sku}</p>
        </div>
      </div>
    ),
  },
  { id: "category", header: "Category", cell: (row) => <span className="text-muted">{row.category}</span> },
  { id: "brand", header: "Brand", cell: (row) => row.brand },
  {
    id: "price",
    header: "Price",
    sortKey: "price",
    align: "right",
    cell: (row) => (
      <div className="whitespace-nowrap">
        <p className="font-semibold">{formatBdt(row.price)}</p>
        {row.originalPrice > row.price ? (
          <p className="text-xs text-muted line-through">{formatBdt(row.originalPrice)}</p>
        ) : null}
      </div>
    ),
  },
  { id: "stock", header: "Stock", cell: (row) => <StockBadge status={row.stockStatus} /> },
];

/** Table demo: search, filters, sort, selection with bulk actions, row menu, paging. */
export function UiKitTable({
  rows,
  total,
  page,
  perPage,
  perPageOptions,
  brands,
}: {
  rows: DemoProductRow[];
  total: number;
  page: number;
  perPage: number;
  perPageOptions: number[];
  brands: SelectOption[];
}) {
  const confirm = useConfirm();
  const toast = useToast();

  const deleteProducts = async (names: string[], done?: () => void) => {
    const ok = await confirm({
      title: names.length === 1 ? "Delete this product?" : `Delete ${names.length} products?`,
      description:
        names.length === 1
          ? `“${names[0]}” will be removed from the store. This can't be undone.`
          : "The selected products will be removed from the store. This can't be undone.",
      confirmLabel: "Delete",
      danger: true,
    });
    if (ok) {
      done?.();
      toast.success(names.length === 1 ? "Product deleted" : `${names.length} products deleted`, "Demo only: nothing was changed.");
    }
  };

  return (
    <>
      <TableToolbar
        searchPlaceholder="Search name or SKU…"
        filters={[
          { param: "brand", label: "Brands", options: brands },
          { param: "stock", label: "Stock", options: stockStatusOptions },
        ]}
      />
      <DataTable
        caption="Products"
        columns={columns}
        rows={rows}
        getRowId={(row) => row.id}
        getRowLabel={(row) => row.name}
        selectable
        bulkActions={(ids, clear) => (
          <>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                toast.info(`${ids.length} products marked as in stock`, "Demo only: nothing was changed.");
                clear();
              }}
            >
              Mark In Stock
            </Button>
            <Button
              size="sm"
              variant="danger"
              icon={Trash2}
              onClick={() => deleteProducts(rows.filter((row) => ids.includes(row.id)).map((row) => row.name), clear)}
            >
              Delete
            </Button>
          </>
        )}
        rowActions={(row) => (
          <ActionMenu
            label={`Actions for ${row.name}`}
            items={[
              { label: "View in store", icon: Eye, href: "/" },
              { label: "Edit", icon: Pencil, onSelect: () => toast.info("Editing comes in A1") },
              { label: "Duplicate", icon: Copy, onSelect: () => toast.success("Product duplicated", "Demo only.") },
              { label: "Delete", icon: Trash2, danger: true, onSelect: () => deleteProducts([row.name]) },
            ]}
          />
        )}
        empty={
          <AdminEmptyState
            icon={PackageSearch}
            title="No products match"
            description="Try a different search or clear the filters."
          />
        }
      />
      {total > 0 ? <TablePagination total={total} page={page} perPage={perPage} perPageOptions={perPageOptions} /> : null}
    </>
  );
}
