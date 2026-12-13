"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUp, LayoutGrid, RotateCcw, Save, X } from "lucide-react";
import { saveFeaturedCategories } from "@/app/admin/(panel)/categories/actions";
import { AdminEmptyState } from "@/components/admin/ui/AdminEmptyState";
import { Badge } from "@/components/admin/ui/Badge";
import { Button, ButtonLink } from "@/components/admin/ui/Button";
import { useToast } from "@/components/admin/ui/Toast";
import { moveItem } from "@/components/admin/products/editor-ui";
import { CategoryIcon } from "@/components/ui/CategoryIcon";
import type { AdminFeaturedCategory } from "@/types/admin-catalog";

/** Order of the home page category tiles; removing a tile turns off "Show on home page". */
export function FeaturedTiles({ tiles }: { tiles: AdminFeaturedCategory[] }) {
  const toast = useToast();
  const [saving, startSaving] = useTransition();
  const [items, setItems] = useState(tiles);

  // Fresh data after a save (or another admin's change) replaces local edits.
  const [seen, setSeen] = useState(tiles);
  if (seen !== tiles) {
    setSeen(tiles);
    setItems(tiles);
  }

  const dirty = items.map((t) => t.id).join() !== tiles.map((t) => t.id).join();

  const save = () =>
    startSaving(async () => {
      const result = await saveFeaturedCategories(items.map((item) => item.id));
      if (result.ok) toast.success(result.message);
      else toast.error("Not saved", result.message);
    });

  if (tiles.length === 0 && items.length === 0) {
    return (
      <AdminEmptyState
        icon={LayoutGrid}
        title="No home page tiles"
        description="Open a category and turn on “Show on home page” to add its tile here."
        action={<ButtonLink href="/admin/categories">Go to categories</ButtonLink>}
      />
    );
  }

  return (
    <div aria-busy={saving || undefined}>
      <div className="flex flex-col gap-3 border-b border-border px-4 py-3.5 sm:flex-row sm:items-center sm:px-5">
        <p className="text-sm text-muted sm:mr-auto">
          {items.length} {items.length === 1 ? "tile" : "tiles"}, shown in this order on the home page. Add a tile from the category’s own page.
        </p>
        <div className="flex gap-2">
          <Button size="sm" variant="secondary" icon={RotateCcw} disabled={!dirty || saving} onClick={() => setItems(tiles)}>
            Reset
          </Button>
          <Button size="sm" icon={Save} loading={saving} disabled={!dirty} onClick={save}>
            Save order
          </Button>
        </div>
      </div>

      <ol aria-label="Home page tiles" className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-3 2xl:grid-cols-4">
        {items.map((tile, index) => (
          <li key={tile.id} className="flex min-w-0 items-center gap-3 rounded-lg border border-border bg-white p-3">
            <span className="w-5 shrink-0 text-center text-xs font-semibold tabular-nums text-muted">{index + 1}</span>
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-background">
              <CategoryIcon name={tile.icon} className="h-6 w-6" />
            </span>
            <div className="min-w-0 flex-1">
              <Link href={`/admin/categories/${encodeURIComponent(tile.id)}/edit`} className="block truncate font-medium hover:text-primary hover:underline">
                {tile.name}
              </Link>
              {tile.isActive ? (
                <p className="truncate text-xs text-muted">/{tile.path}</p>
              ) : (
                <Badge tone="neutral" className="mt-0.5">
                  Hidden: not shown
                </Badge>
              )}
            </div>
            <div className="flex shrink-0 items-center">
              <button
                type="button"
                onClick={() => setItems(moveItem(items, index, index - 1))}
                disabled={index === 0 || saving}
                aria-label={`Move ${tile.name} up`}
                className="flex h-8 w-8 items-center justify-center rounded text-muted hover:bg-background hover:text-foreground disabled:opacity-30"
              >
                <ArrowUp className="h-4 w-4" aria-hidden />
              </button>
              <button
                type="button"
                onClick={() => setItems(moveItem(items, index, index + 1))}
                disabled={index === items.length - 1 || saving}
                aria-label={`Move ${tile.name} down`}
                className="flex h-8 w-8 items-center justify-center rounded text-muted hover:bg-background hover:text-foreground disabled:opacity-30"
              >
                <ArrowDown className="h-4 w-4" aria-hidden />
              </button>
              <button
                type="button"
                onClick={() => setItems(items.filter((item) => item.id !== tile.id))}
                disabled={saving}
                aria-label={`Remove ${tile.name} from the home page`}
                className="flex h-8 w-8 items-center justify-center rounded text-muted hover:bg-danger/10 hover:text-danger disabled:opacity-30"
              >
                <X className="h-4 w-4" aria-hidden />
              </button>
            </div>
          </li>
        ))}
      </ol>
      {items.length === 0 ? <p className="px-5 pb-5 text-sm text-muted">All tiles removed. Save to clear the home page grid.</p> : null}
    </div>
  );
}
