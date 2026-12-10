"use client";

import { useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { useUrlParams } from "./use-url-params";
import { cx } from "./cx";

export type Column<Row> = {
  id: string;
  header: string;
  cell: (row: Row) => ReactNode;
  /** Enables header sorting through `?sort=key` / `?sort=-key`. */
  sortKey?: string;
  align?: "left" | "right" | "center";
  /** Leave out of the mobile card (e.g. a thumbnail already shown in the title). */
  hideOnMobile?: boolean;
  /** Extra classes for this column's header and cells (widths). */
  className?: string;
};

type Props<Row> = {
  /** Read by screen readers, e.g. "Products". */
  caption: string;
  columns: Column<Row>[];
  rows: Row[];
  getRowId: (row: Row) => string;
  /** Names the row for its checkbox, e.g. the product name. */
  getRowLabel?: (row: Row) => string;
  /** Column shown as the card title on phones; defaults to the first column. */
  titleColumn?: string;
  /** Row checkboxes, and `bulkActions` once something is selected. */
  selectable?: boolean;
  bulkActions?: (selectedIds: string[], clearSelection: () => void) => ReactNode;
  /** Trailing cell per row, usually an <ActionMenu>. */
  rowActions?: (row: Row) => ReactNode;
  /** Shown instead of the table when `rows` is empty. */
  empty?: ReactNode;
};

const alignClass = { left: "text-left", right: "text-right", center: "text-center" } as const;

function SortIcon({ direction }: { direction: "asc" | "desc" | null }) {
  const Icon = direction === "asc" ? ArrowUp : direction === "desc" ? ArrowDown : ArrowUpDown;
  return <Icon className={cx("h-3.5 w-3.5", direction ? "text-primary" : "text-muted/60")} strokeWidth={2.25} aria-hidden />;
}

function SelectBox({
  checked,
  indeterminate = false,
  label,
  onChange,
}: {
  checked: boolean;
  indeterminate?: boolean;
  label: string;
  onChange: (checked: boolean) => void;
}) {
  return (
    <input
      type="checkbox"
      ref={(element) => {
        if (element) {
          element.indeterminate = indeterminate;
        }
      }}
      checked={checked}
      onChange={(event) => onChange(event.target.checked)}
      aria-label={label}
      className="h-4 w-4 cursor-pointer rounded border-border accent-primary"
    />
  );
}

/**
 * Admin list: a table from md up and stacked cards below. Sorting lives in the
 * URL (the server sorts); selection is local to the current page.
 * Must render below a <Suspense> boundary.
 */
export function DataTable<Row>({
  caption,
  columns,
  rows,
  getRowId,
  getRowLabel,
  titleColumn,
  selectable = false,
  bulkActions,
  rowActions,
  empty,
}: Props<Row>) {
  const { searchParams, setParams } = useUrlParams();
  const [selected, setSelected] = useState<Set<string>>(() => new Set());

  const sort = searchParams.get("sort") ?? "";
  const sortDirection = (key: string) => (sort === key ? "asc" : sort === `-${key}` ? "desc" : null);
  const toggleSort = (key: string) => {
    const current = sortDirection(key);
    setParams({ sort: current === null ? key : current === "asc" ? `-${key}` : null });
  };

  const rowIds = rows.map(getRowId);
  const rowLabel = (row: Row, index: number) => `Select ${getRowLabel ? getRowLabel(row) : `row ${index + 1}`}`;
  // Ignore selections from rows no longer on screen (after paging or filtering).
  const selectedIds = rowIds.filter((id) => selected.has(id));
  const allSelected = rowIds.length > 0 && selectedIds.length === rowIds.length;
  const someSelected = selectedIds.length > 0 && !allSelected;

  const clearSelection = () => setSelected(new Set());
  const toggleRow = (id: string, on: boolean) =>
    setSelected((current) => {
      const next = new Set(current);
      if (on) {
        next.add(id);
      } else {
        next.delete(id);
      }
      return next;
    });
  const toggleAll = (on: boolean) => setSelected(on ? new Set(rowIds) : new Set());

  if (rows.length === 0) {
    return <>{empty ?? <p className="px-5 py-12 text-center text-sm text-muted">Nothing to show.</p>}</>;
  }

  const title = columns.find((column) => column.id === titleColumn) ?? columns[0];
  const cardColumns = columns.filter((column) => column !== title && !column.hideOnMobile);

  return (
    <div>
      {selectable && selectedIds.length > 0 ? (
        <div className="flex flex-wrap items-center gap-3 border-b border-primary/20 bg-primary/5 px-4 py-2.5 sm:px-5">
          <p className="text-sm font-semibold text-primary" aria-live="polite">
            {selectedIds.length} selected
          </p>
          <div className="flex flex-wrap items-center gap-2">{bulkActions?.(selectedIds, clearSelection)}</div>
          <button
            type="button"
            onClick={clearSelection}
            className="ml-auto text-sm font-medium text-muted hover:text-foreground hover:underline"
          >
            Clear selection
          </button>
        </div>
      ) : null}

      {/* md and up: table */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full border-collapse text-sm">
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr className="border-b border-border bg-background/70">
              {selectable ? (
                <th scope="col" className="w-12 py-3 pl-5 pr-2 text-left">
                  <SelectBox
                    checked={allSelected}
                    indeterminate={someSelected}
                    label={allSelected ? "Deselect all rows" : "Select all rows"}
                    onChange={toggleAll}
                  />
                </th>
              ) : null}
              {columns.map((column) => {
                const direction = column.sortKey ? sortDirection(column.sortKey) : null;
                return (
                  <th
                    key={column.id}
                    scope="col"
                    aria-sort={direction === "asc" ? "ascending" : direction === "desc" ? "descending" : undefined}
                    className={cx(
                      "whitespace-nowrap px-4 py-3 text-xs font-semibold uppercase tracking-wide text-muted first:pl-5 last:pr-5",
                      alignClass[column.align ?? "left"],
                      column.className,
                    )}
                  >
                    {column.sortKey ? (
                      <button
                        type="button"
                        onClick={() => toggleSort(column.sortKey!)}
                        className={cx(
                          "inline-flex items-center gap-1.5 uppercase hover:text-foreground",
                          column.align === "right" && "flex-row-reverse",
                        )}
                      >
                        {column.header}
                        <SortIcon direction={direction} />
                      </button>
                    ) : (
                      column.header
                    )}
                  </th>
                );
              })}
              {rowActions ? (
                <th scope="col" className="w-14 py-3 pr-5">
                  <span className="sr-only">Actions</span>
                </th>
              ) : null}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => {
              const id = rowIds[index];
              const isSelected = selected.has(id);
              return (
                <tr
                  key={id}
                  className={cx(
                    "border-b border-border transition-colors last:border-b-0",
                    isSelected ? "bg-primary/5" : "hover:bg-background/60",
                  )}
                >
                  {selectable ? (
                    <td className="py-3 pl-5 pr-2">
                      <SelectBox checked={isSelected} label={rowLabel(row, index)} onChange={(on) => toggleRow(id, on)} />
                    </td>
                  ) : null}
                  {columns.map((column) => (
                    <td
                      key={column.id}
                      className={cx(
                        "px-4 py-3 align-middle text-foreground first:pl-5 last:pr-5",
                        alignClass[column.align ?? "left"],
                        column.className,
                      )}
                    >
                      {column.cell(row)}
                    </td>
                  ))}
                  {rowActions ? <td className="py-3 pr-5 text-right">{rowActions(row)}</td> : null}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Phones: cards */}
      <div className="md:hidden">
        {selectable ? (
          <div className="flex items-center gap-3 border-b border-border bg-background/70 px-4 py-2.5">
            <SelectBox
              checked={allSelected}
              indeterminate={someSelected}
              label={allSelected ? "Deselect all rows" : "Select all rows"}
              onChange={toggleAll}
            />
            <span className="text-xs font-semibold uppercase tracking-wide text-muted">Select all</span>
          </div>
        ) : null}
        <ul aria-label={caption}>
          {rows.map((row, index) => {
            const id = rowIds[index];
            const isSelected = selected.has(id);
            return (
              <li key={id} className={cx("border-b border-border px-4 py-3.5 last:border-b-0", isSelected && "bg-primary/5")}>
                <div className="flex items-start gap-3">
                  {selectable ? (
                    <div className="pt-0.5">
                      <SelectBox checked={isSelected} label={rowLabel(row, index)} onChange={(on) => toggleRow(id, on)} />
                    </div>
                  ) : null}
                  <div className="min-w-0 flex-1 text-sm">{title.cell(row)}</div>
                  {rowActions ? <div className="-mr-1 -mt-1 shrink-0">{rowActions(row)}</div> : null}
                </div>
                {cardColumns.length > 0 ? (
                  <dl className={cx("mt-3 grid grid-cols-2 gap-x-4 gap-y-2.5 text-sm", selectable && "pl-7")}>
                    {cardColumns.map((column) => (
                      <div key={column.id} className="min-w-0">
                        <dt className="text-[11px] font-semibold uppercase tracking-wide text-muted">{column.header}</dt>
                        <dd className="mt-0.5 text-foreground">{column.cell(row)}</dd>
                      </div>
                    ))}
                  </dl>
                ) : null}
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
