"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronDown, ChevronRight, X } from "lucide-react";
import { Collapse } from "@/components/ui/Collapse";
import type { Category } from "@/types/category";
import { categoryHref } from "@/lib/catalog";
import { mobileDrawerViewportClass } from "@/components/layout/mobile-drawer-viewport";
import { useMobileNav } from "@/components/layout/mobile-nav-context";
import { useDialogFocus } from "@/components/layout/use-dialog-focus";

const drawerWidthClass = "w-[min(88vw,21rem)]";
const drawerEdgeClass = "left-[min(88vw,21rem)]";

/** Left inset for rows at `depth` (top level is 0); deeper levels step in. */
const indent = (depth: number) => ({ paddingLeft: `${1 + Math.min(depth, 5) * 0.75}rem` });

type BranchProps = {
  /** Slug of the expanded category at each depth. */
  expandedPath: string[];
  onToggle: (depth: number, slug: string) => void;
  onNavigate: () => void;
};

export function MobileCategoryDrawer({ categories }: { categories: Category[] }) {
  const { categoryDrawerOpen, closeCategoryDrawer } = useMobileNav();
  const [expandedPath, setExpandedPath] = useState<string[]>([]);
  const dialogRef = useDialogFocus<HTMLDivElement>(categoryDrawerOpen, closeCategoryDrawer);

  // One open branch per level; opening a sibling collapses the previous one.
  const toggle = (depth: number, slug: string) => {
    setExpandedPath((path) =>
      path[depth] === slug ? path.slice(0, depth) : [...path.slice(0, depth), slug],
    );
  };

  return (
    <div
      ref={dialogRef}
      className={`${mobileDrawerViewportClass} ${
        categoryDrawerOpen ? "pointer-events-auto" : "pointer-events-none"
      }`}
      role="dialog"
      aria-modal="true"
      aria-label="Product categories"
      inert={!categoryDrawerOpen}
    >
      <div
        aria-hidden
        className={`absolute inset-0 bg-black/55 transition-opacity duration-300 ${
          categoryDrawerOpen ? "opacity-100" : "opacity-0"
        }`}
        onClick={closeCategoryDrawer}
      />

      <aside
        className={`absolute bottom-0 left-0 top-0 flex ${drawerWidthClass} flex-col bg-white shadow-xl transition-transform duration-300 ease-out motion-reduce:transition-none ${
          categoryDrawerOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <nav className="flex-1 overflow-y-auto overscroll-contain" aria-label="Categories">
          <ul>
            {categories.map((category) => (
              <CategoryRow
                key={category.slug}
                category={category}
                depth={0}
                expandedPath={expandedPath}
                onToggle={toggle}
                onNavigate={closeCategoryDrawer}
              />
            ))}
          </ul>
        </nav>
      </aside>

      <button
        type="button"
        aria-label="Close categories menu"
        className={`absolute ${drawerEdgeClass} top-2 z-[71] flex h-10 w-10 items-center justify-center text-white/95 transition-opacity duration-300 hover:text-white ${
          categoryDrawerOpen ? "opacity-100" : "opacity-0"
        }`}
        onClick={closeCategoryDrawer}
      >
        <X className="h-7 w-7" strokeWidth={1.75} aria-hidden />
      </button>
    </div>
  );
}

/** A category at any depth: a link when it is a leaf, otherwise an accordion. */
function CategoryRow({
  category,
  depth,
  expandedPath,
  onToggle,
  onNavigate,
}: BranchProps & { category: Category; depth: number }) {
  const children = category.children ?? [];
  const isTop = depth === 0;
  const isOpen = expandedPath[depth] === category.slug;
  const rowText = isTop ? "py-3.5 text-sm font-bold" : depth === 1 ? "py-3 text-sm font-medium" : "py-2.5 text-sm";

  if (children.length === 0) {
    return (
      <li className={isTop ? "border-b border-border" : undefined}>
        <Link
          href={categoryHref(category)}
          style={indent(depth)}
          className={`flex w-full items-center justify-between pr-4 text-foreground ${rowText}`}
          onClick={onNavigate}
        >
          {category.name}
          {depth < 2 && (
            <ChevronRight
              className={`shrink-0 text-muted ${isTop ? "h-4 w-4" : "h-3.5 w-3.5"}`}
              strokeWidth={2}
              aria-hidden
            />
          )}
        </Link>
      </li>
    );
  }

  return (
    <li className={isTop ? "border-b border-border" : undefined}>
      <button
        type="button"
        style={indent(depth)}
        className={`flex w-full items-center justify-between pr-4 text-left text-foreground transition-colors duration-300 ${rowText} ${
          !isTop && isOpen ? "bg-background" : ""
        }`}
        onClick={() => onToggle(depth, category.slug)}
        aria-expanded={isOpen}
      >
        <span>{category.name}</span>
        <span
          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-sm ${
            !isTop && isOpen ? "bg-border" : ""
          } ${isTop ? "-my-1.5 -mr-1.5" : ""}`}
        >
          <ChevronDown
            className={`h-4 w-4 text-muted transition-transform duration-300 motion-reduce:transition-none ${
              isOpen ? "rotate-180" : ""
            }`}
            strokeWidth={2}
            aria-hidden
          />
        </span>
      </button>

      <Collapse open={isOpen}>
        <ul className={isTop ? "pb-1" : "bg-background py-1"}>
          <li>
            <Link
              href={categoryHref(category)}
              style={indent(depth + 1)}
              className="block py-2.5 pr-4 text-sm font-semibold text-primary"
              onClick={onNavigate}
            >
              All {category.name}
            </Link>
          </li>
          {children.map((child) => (
            <CategoryRow
              key={child.slug}
              category={child}
              depth={depth + 1}
              expandedPath={expandedPath}
              onToggle={onToggle}
              onNavigate={onNavigate}
            />
          ))}
        </ul>
      </Collapse>
    </li>
  );
}
