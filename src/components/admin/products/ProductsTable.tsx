"use client";

import { useTransition } from "react";
import Link from "next/link";
import { Eye, EyeOff, Globe, PackagePlus, PackageSearch, Pencil, Plus, Trash2 } from "lucide-react";
import { bulkProducts } from "@/app/admin/(panel)/products/actions";
import { ProductImage } from "@/components/product/ProductImage";
import { ActionMenu } from "@/components/admin/ui/ActionMenu";
import { AdminEmptyState } from "@/components/admin/ui/AdminEmptyState";
import { Badge, StockBadge, stockStatusOptions } from "@/components/admin/ui/Badge";
import { Button, ButtonLink } from "@/components/admin/ui/Button";
import { useConfirm } from "@/components/admin/ui/ConfirmDialog";
import { DataTable, type Column } from "@/components/admin/ui/DataTable";
import { SelectControl, type SelectOption } from "@/components/admin/ui/fields";
import { TablePagination } from "@/components/admin/ui/TablePagination";
import { TableToolbar } from "@/components/admin/ui/TableToolbar";
import { useToast } from "@/components/admin/ui/Toast";
import { formatBdt } from "@/lib/format";
import type { AdminProductListItem, BulkProductAction } from "@/types/admin-product";
import type { StockStatus } from "@/types/product";

const dateFormat = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Dhaka" });

const columns: Column<AdminProductListItem>[] = [
  {
    id: "product",
    header: "Product",
    sortKey: "name",
    className: "min-w-72",
    cell: (row) => (
      <div className="flex items-center gap-3">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-md border border-border bg-white">
          {row.image ? (
            <ProductImage src={row.image} alt="" width={44} height={44} className="h-10 w-10 object-contain" />
          ) : (
            <PackageSearch className="h-5 w-5 text-muted" strokeWidth={1.75} aria-hidden />
          )}
        </span>
        <div className="min-w-0">
          <Link href={`/admin/products/${row.id}/edit`} className="line-clamp-2 font-medium leading-snug text-foreground hover:text-primary hover:underline">
            {row.name}
          </Link>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-muted">
            {row.sku ? <span>SKU: {row.sku}</span> : null}
            {!row.isActive ? <Badge tone="neutral">Draft</Badge> : null}
          </p>
        </div>
      </div>
    ),
  },
  { id: "category", header: "Category", cell: (row) => <span className="text-muted">{row.categoryName}</span> },
  { id: "brand", header: "Brand", cell: (row) => row.brand },
  {
    id: "price",
    header: "Price",
    sortKey: "price",
    align: "right",
    cell: (row) => (
      <div className="whitespace-nowrap">
        <p className="font-semibold">{formatBdt(row.price)}</p>
        {row.originalPrice > row.price ? <p className="text-xs text-muted line-through">{formatBdt(row.originalPrice)}</p> : null}
      </div>
    ),
  },
  {
    id: "stock",
    header: "Stock",
    cell: (row) => (
      <div>
        <StockBadge status={row.stockStatus} />
        {row.stockQuantity !== null ? (
          <p className={`mt-1 text-xs ${row.stockQuantity <= 3 ? "font-semibold text-danger" : "text-muted"}`}>
            {row.stockQuantity} {row.stockQuantity === 1 ? "unit" : "units"}
          </p>
        ) : null}
      </div>
    ),
  },
  {
    id: "updated",
    header: "Updated",
    sortKey: "updated",
    hideOnMobile: true,
    cell: (row) => <span className="whitespace-nowrap text-muted">{dateFormat.format(new Date(row.updatedAt))}</span>,
  },
];

/** Product list body: toolbar, table with bulk and row actions, pagination. */
export function ProductsTable({
  rows,
  meta,
  brands,
  categories,
  filtered,
}: {
  rows: AdminProductListItem[];
  meta: { total: number; page: number; perPage: number };
  brands: SelectOption[];
  categories: SelectOption[];
  /** Search or a filter is active (changes the empty state). */
  filtered: boolean;
}) {
  const toast = useToast();
  const confirm = useConfirm();
  const [pending, startTransition] = useTransition();

  const run = (request: BulkProductAction, done?: () => void) =>
    startTransition(async () => {
      const result = await bulkProducts(request);
      if (result.ok) {
        toast.success(result.message, result.detail);
        // The action calls updateTag, which re-renders this list with fresh data.
        done?.();
      } else {
        toast.error("Nothing was changed", result.message);
      }
    });

  const confirmDelete = async (items: AdminProductListItem[], done?: () => void) => {
    const ok = await confirm({
      title: items.length === 1 ? "Delete this product?" : `Delete ${items.length} products?`,
      description:
        items.length === 1
          ? `“${items[0].name}” will be removed from the store. This can't be undone.`
          : "The selected products will be removed from the store. This can't be undone.",
      confirmLabel: "Delete",
      danger: true,
    });
    if (ok) {
      run({ action: "delete", ids: items.map((item) => item.id) }, done);
    }
  };

  return (
    <div aria-busy={pending || undefined} className={pending ? "opacity-70 transition-opacity" : undefined}>
      <TableToolbar
        searchPlaceholder="Search name, SKU or code…"
        filters={[
          { param: "category", label: "Categories", options: categories },
          { param: "brand", label: "Brands", options: brands },
          { param: "stock", label: "Stock", options: stockStatusOptions },
          {
            param: "status",
            label: "Statuses",
            options: [
              { value: "published", label: "Published" },
              { value: "draft", label: "Draft" },
            ],
          },
        ]}
      />
      <DataTable
        caption="Products"
        columns={columns}
        rows={rows}
        getRowId={(row) => row.id}
        getRowLabel={(row) => row.name}
        selectable
        bulkActions={(ids, clear) => {
          const selected = rows.filter((row) => ids.includes(row.id));
          return (
            <>
              <Button size="sm" variant="secondary" icon={Globe} disabled={pending} onClick={() => run({ action: "publish", ids }, clear)}>
                Publish
              </Button>
              <Button size="sm" variant="secondary" icon={EyeOff} disabled={pending} onClick={() => run({ action: "unpublish", ids }, clear)}>
                Unpublish
              </Button>
              <SelectControl
                aria-label="Set stock status of selected products"
                value=""
                disabled={pending}
                onChange={(event) => {
                  if (event.target.value) {
                    run({ action: "stock", ids, stockStatus: event.target.value as StockStatus }, clear);
                  }
                }}
                placeholder="Set stock…"
                options={stockStatusOptions}
                className="w-36 [&_select]:h-9"
              />
              <Button size="sm" variant="danger" icon={Trash2} disabled={pending} onClick={() => confirmDelete(selected, clear)}>
                Delete
              </Button>
            </>
          );
        }}
        rowActions={(row) => (
          <ActionMenu
            label={`Actions for ${row.name}`}
            items={[
              { label: "Edit", icon: Pencil, href: `/admin/products/${row.id}/edit` },
              { label: "View in store", icon: Eye, href: `/${row.slug}`, external: true, disabled: !row.isActive },
              row.isActive
                ? { label: "Move to drafts", icon: EyeOff, onSelect: () => run({ action: "unpublish", ids: [row.id] }) }
                : { label: "Publish", icon: Globe, onSelect: () => run({ action: "publish", ids: [row.id] }) },
              { label: "Delete", icon: Trash2, danger: true, onSelect: () => confirmDelete([row]) },
            ]}
          />
        )}
        empty={
          filtered ? (
            <AdminEmptyState icon={PackageSearch} title="No products match" description="Try a different search or clear the filters." />
          ) : (
            <AdminEmptyState
              icon={PackagePlus}
              title="No products yet"
              description="Add your first product to start selling."
              action={
                <ButtonLink href="/admin/products/new" icon={Plus}>
                  Add Product
                </ButtonLink>
              }
            />
          )
        }
      />
      {meta.total > 0 ? <TablePagination total={meta.total} page={meta.page} perPage={meta.perPage} /> : null}
    </div>
  );
}
