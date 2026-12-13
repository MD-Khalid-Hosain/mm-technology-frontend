"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUp, ChevronRight, Eye, FolderPlus, FolderTree, Pencil, Search, SearchX, Star, Trash2, X } from "lucide-react";
import { deleteCategory, reorderCategories } from "@/app/admin/(panel)/categories/actions";
import { ActionMenu } from "@/components/admin/ui/ActionMenu";
import { AdminEmptyState } from "@/components/admin/ui/AdminEmptyState";
import { Badge } from "@/components/admin/ui/Badge";
import { Button, ButtonLink } from "@/components/admin/ui/Button";
import { useConfirm } from "@/components/admin/ui/ConfirmDialog";
import { controlClass } from "@/components/admin/ui/fields";
import { useToast } from "@/components/admin/ui/Toast";
import { cx } from "@/components/admin/ui/cx";
import type { AdminCategoryNode } from "@/types/admin-catalog";

const MAX_DEPTH = 4;

type Row = { node: AdminCategoryNode; level: number; index: number; siblings: AdminCategoryNode[]; hiddenParent: boolean };

function countAll(nodes: AdminCategoryNode[]): number {
  return nodes.reduce((sum, node) => sum + 1 + countAll(node.children), 0);
}

/** Ids of nodes that match the search, plus their ancestors (so matches stay in context). */
function matchingIds(nodes: AdminCategoryNode[], words: string[]): Set<string> {
  const out = new Set<string>();
  const walk = (node: AdminCategoryNode): boolean => {
    const self = words.every((word) => `${node.name} ${node.slug}`.toLowerCase().includes(word));
    const child = node.children.map(walk).some(Boolean);
    if (self || child) out.add(node.id);
    return self || child;
  };
  nodes.forEach(walk);
  return out;
}

/** The whole category tree with expand / collapse, search, reorder and row actions. */
export function CategoryTree({ tree }: { tree: AdminCategoryNode[] }) {
  const toast = useToast();
  const confirm = useConfirm();
  const [pending, startTransition] = useTransition();
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set());
  const [query, setQuery] = useState("");

  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const searching = words.length > 0;
  const matches = searching ? matchingIds(tree, words) : null;

  const rows: Row[] = [];
  const walk = (nodes: AdminCategoryNode[], level: number, hiddenParent: boolean) => {
    const visible = matches ? nodes.filter((node) => matches.has(node.id)) : nodes;
    visible.forEach((node) => {
      rows.push({ node, level, index: nodes.indexOf(node), siblings: nodes, hiddenParent });
      if (node.children.length && (searching || expanded.has(node.id))) {
        walk(node.children, level + 1, hiddenParent || !node.isActive);
      }
    });
  };
  walk(tree, 1, false);

  const parents = useMemo(() => {
    const ids: string[] = [];
    const collect = (nodes: AdminCategoryNode[]) =>
      nodes.forEach((node) => {
        if (node.children.length) {
          ids.push(node.id);
          collect(node.children);
        }
      });
    collect(tree);
    return ids;
  }, [tree]);

  const toggle = (id: string) =>
    setExpanded((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const move = (row: Row, offset: -1 | 1) => {
    const ids = row.siblings.map((sibling) => sibling.id);
    const [moved] = ids.splice(row.index, 1);
    ids.splice(row.index + offset, 0, moved);
    startTransition(async () => {
      const result = await reorderCategories(row.node.parentId, ids);
      if (result.ok) toast.success(result.message, row.node.name);
      else toast.error("Order not saved", result.message);
    });
  };

  const remove = async (node: AdminCategoryNode) => {
    if (node.children.length || node.productCount) {
      const parts = [
        node.children.length ? `${node.children.length} sub-${node.children.length === 1 ? "category" : "categories"}` : "",
        node.productCount ? `${node.productCount} ${node.productCount === 1 ? "product" : "products"}` : "",
      ].filter(Boolean);
      toast.error("Can't delete yet", `Move or delete its ${parts.join(" and ")} first.`);
      return;
    }
    const ok = await confirm({
      title: "Delete this category?",
      description: `“${node.name}” will be removed from the menu and its page will stop working. This can't be undone.`,
      confirmLabel: "Delete",
      danger: true,
    });
    if (!ok) return;
    startTransition(async () => {
      const result = await deleteCategory(node.id);
      if (result.ok) toast.success(result.message, node.name);
      else toast.error("Could not delete", result.message);
    });
  };

  if (tree.length === 0) {
    return (
      <AdminEmptyState
        icon={FolderTree}
        title="No categories yet"
        description="Categories build the store menu and the category pages."
        action={
          <ButtonLink href="/admin/categories/new" icon={FolderPlus}>
            Add Category
          </ButtonLink>
        }
      />
    );
  }

  const total = countAll(tree);

  return (
    <div aria-busy={pending || undefined} className={pending ? "opacity-70 transition-opacity" : undefined}>
      <div className="flex flex-col gap-3 border-b border-border px-4 py-3.5 sm:flex-row sm:items-center sm:px-5">
        <div className="relative sm:w-80">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search categories…"
            aria-label="Search categories"
            className={cx(controlClass, "pl-9 pr-9")}
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded text-muted hover:text-foreground"
            >
              <X className="h-4 w-4" aria-hidden />
            </button>
          ) : null}
        </div>
        <p className="text-sm text-muted sm:mr-auto">
          {tree.length} top-level · {total} in total
        </p>
        {!searching ? (
          <div className="flex gap-2">
            <Button size="sm" variant="secondary" onClick={() => setExpanded(new Set(parents))}>
              Expand all
            </Button>
            <Button size="sm" variant="secondary" onClick={() => setExpanded(new Set())} disabled={expanded.size === 0}>
              Collapse all
            </Button>
          </div>
        ) : null}
      </div>

      {rows.length === 0 ? (
        <AdminEmptyState icon={SearchX} title="No categories match" description="Try another name or URL." />
      ) : (
        <>
          <div className="hidden grid-cols-[minmax(0,1fr)_7rem_2.5rem] gap-3 border-b border-border bg-background/60 px-5 py-2 text-xs font-semibold uppercase tracking-wide text-muted md:grid">
            <span>Category</span>
            <span className="text-right">Products</span>
            <span className="sr-only">Actions</span>
          </div>
          <ul aria-label="Categories" className="divide-y divide-border">
            {rows.map((row) => {
              const { node, level } = row;
              const open = searching || expanded.has(node.id);
              const hidden = !node.isActive || row.hiddenParent;
              return (
                <li key={node.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-2.5 hover:bg-background/50 sm:px-5 md:grid-cols-[minmax(0,1fr)_7rem_2.5rem]">
                  <div className="flex min-w-0 items-center gap-1.5" style={{ paddingLeft: `${(level - 1) * 1.25}rem` }}>
                    {node.children.length ? (
                      <button
                        type="button"
                        onClick={() => toggle(node.id)}
                        disabled={searching}
                        aria-expanded={open}
                        aria-label={`${open ? "Collapse" : "Expand"} ${node.name}`}
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded text-muted hover:bg-background hover:text-foreground disabled:opacity-60"
                      >
                        <ChevronRight className={cx("h-4 w-4 transition-transform motion-reduce:transition-none", open && "rotate-90")} aria-hidden />
                      </button>
                    ) : (
                      <span className="w-7 shrink-0" aria-hidden />
                    )}
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <Link
                          href={`/admin/categories/${encodeURIComponent(node.id)}/edit`}
                          className={cx("font-medium hover:text-primary hover:underline", hidden ? "text-muted" : "text-foreground")}
                        >
                          {node.name}
                        </Link>
                        {node.children.length ? <span className="text-xs text-muted">({node.children.length})</span> : null}
                        {!node.isActive ? <Badge tone="neutral">Hidden</Badge> : null}
                        {node.isActive && row.hiddenParent ? <Badge tone="neutral">Parent hidden</Badge> : null}
                        {node.isFeatured ? (
                          <Badge tone="warning">
                            <Star className="h-3 w-3" aria-hidden /> Home page
                          </Badge>
                        ) : null}
                      </p>
                      <p className="truncate text-xs text-muted">/{node.path}</p>
                    </div>
                  </div>
                  <p className="hidden text-right text-sm tabular-nums md:block">
                    <span className={node.totalProductCount ? "text-foreground" : "text-muted"}>{node.totalProductCount}</span>
                    {node.children.length && node.productCount !== node.totalProductCount ? (
                      <span className="block text-xs text-muted">{node.productCount} direct</span>
                    ) : null}
                  </p>
                  <div className="flex items-center gap-2 justify-self-end">
                    <span className="text-xs tabular-nums text-muted md:hidden">{node.totalProductCount} items</span>
                    <ActionMenu
                      label={`Actions for ${node.name}`}
                      items={[
                        { label: "Edit", icon: Pencil, href: `/admin/categories/${encodeURIComponent(node.id)}/edit` },
                        {
                          label: "Add sub-category",
                          icon: FolderPlus,
                          href: `/admin/categories/new?parent=${encodeURIComponent(node.id)}`,
                          disabled: level >= MAX_DEPTH,
                        },
                        { label: "Move up", icon: ArrowUp, onSelect: () => move(row, -1), disabled: searching || row.index === 0 || pending },
                        {
                          label: "Move down",
                          icon: ArrowDown,
                          onSelect: () => move(row, 1),
                          disabled: searching || row.index === row.siblings.length - 1 || pending,
                        },
                        { label: "View in store", icon: Eye, href: `/${node.path}`, external: true, disabled: hidden },
                        { label: "Delete", icon: Trash2, danger: true, onSelect: () => remove(node) },
                      ]}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}
