"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronDown, ChevronRight, X } from "lucide-react";
import { categoryMenus } from "@/data/categoryMenu";
import { mainNavCategories } from "@/data/nav";
import type { CategoryMenuItem } from "@/types/category-menu";
import { mobileDrawerViewportClass } from "@/components/layout/mobile-drawer-viewport";
import { useMobileNav } from "@/components/layout/mobile-nav-context";

const drawerWidthClass = "w-[min(88vw,21rem)]";
const drawerEdgeClass = "left-[min(88vw,21rem)]";

const drawerLabels: Partial<Record<(typeof mainNavCategories)[number], string>> = {
  Laptop: "Laptop & Notebooks",
  Desktop: "Desktop PC",
  Components: "PC Components",
  "Phone & Tab": "Smartphone & Tablet",
};

export function MobileCategoryDrawer() {
  const { categoryDrawerOpen, closeCategoryDrawer } = useMobileNav();
  const [expandedTop, setExpandedTop] = useState<string | null>(null);
  const [expandedSub, setExpandedSub] = useState<string | null>(null);

  const toggleTop = (cat: string) => {
    if (expandedTop === cat) {
      setExpandedTop(null);
      setExpandedSub(null);
      return;
    }
    setExpandedTop(cat);
    setExpandedSub(null);
  };

  const toggleSub = (itemId: string) => {
    setExpandedSub((current) => (current === itemId ? null : itemId));
  };

  return (
    <div
      className={`${mobileDrawerViewportClass} ${
        categoryDrawerOpen ? "pointer-events-auto" : "pointer-events-none"
      }`}
      role="dialog"
      aria-modal="true"
      aria-hidden={!categoryDrawerOpen}
      aria-label="Categories"
    >
      <button
        type="button"
        aria-label="Close menu overlay"
        className={`absolute inset-0 bg-black/55 transition-opacity duration-300 ${
          categoryDrawerOpen ? "opacity-100" : "opacity-0"
        }`}
        onClick={closeCategoryDrawer}
        tabIndex={categoryDrawerOpen ? 0 : -1}
      />

      <button
        type="button"
        aria-label="Close menu"
        className={`absolute ${drawerEdgeClass} top-2 z-[71] flex h-9 w-9 -translate-x-2 items-center justify-center text-white/95 transition-opacity duration-300 hover:text-white ${
          categoryDrawerOpen ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
        onClick={closeCategoryDrawer}
        tabIndex={categoryDrawerOpen ? 0 : -1}
      >
        <X className="h-7 w-7" strokeWidth={1.75} />
      </button>

      <aside
        className={`absolute bottom-0 left-0 top-0 flex ${drawerWidthClass} flex-col bg-white shadow-xl transition-transform duration-300 ease-out ${
          categoryDrawerOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <nav
          className="flex-1 overflow-y-auto overscroll-contain font-[family-name:var(--font-open-sans)]"
          aria-label="Categories"
        >
          <ul>
            {mainNavCategories.map((cat) => {
              const label = drawerLabels[cat] ?? cat;
              const menu = categoryMenus[cat];
              const items: CategoryMenuItem[] =
                menu?.items ?? [
                  {
                    id: `shop-${cat}`,
                    label: `Shop ${label}`,
                    href: "#",
                  },
                ];
              const topOpen = expandedTop === cat;

              return (
                <li key={cat} className="border-b border-border">
                  <button
                    type="button"
                    className={`flex w-full items-center justify-between px-4 py-3.5 text-left text-sm font-bold text-foreground ${
                      topOpen ? "bg-white" : "bg-white"
                    }`}
                    onClick={() => toggleTop(cat)}
                    aria-expanded={topOpen}
                  >
                    <span>{label}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-muted transition-transform ${
                        topOpen ? "rotate-180" : ""
                      }`}
                      strokeWidth={2}
                    />
                  </button>

                  {topOpen && (
                    <ul className="pb-1">
                      {items.map((item) => (
                        <MobileSubCategoryRow
                          key={item.id}
                          item={item}
                          isOpen={expandedSub === item.id}
                          onToggle={() => toggleSub(item.id)}
                          onNavigate={closeCategoryDrawer}
                        />
                      ))}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
        </nav>
      </aside>
    </div>
  );
}

function MobileSubCategoryRow({
  item,
  isOpen,
  onToggle,
  onNavigate,
}: {
  item: CategoryMenuItem;
  isOpen: boolean;
  onToggle: () => void;
  onNavigate: () => void;
}) {
  const hasFlyout = Boolean(item.flyout && item.flyout.length > 0);

  if (!hasFlyout) {
    return (
      <li>
        <Link
          href={item.href}
          className="flex items-center justify-between py-3 pl-6 pr-4 text-sm font-medium text-foreground"
          onClick={onNavigate}
        >
          {item.label}
          <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted" strokeWidth={2} />
        </Link>
      </li>
    );
  }

  return (
    <li>
      <button
        type="button"
        className={`flex w-full items-center justify-between py-3 pl-6 pr-4 text-left text-sm font-medium text-foreground ${
          isOpen ? "bg-[#eef2f7]" : "bg-white"
        }`}
        onClick={onToggle}
        aria-expanded={isOpen}
      >
        <span>{item.label}</span>
        <span
          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-sm ${
            isOpen ? "bg-[#dfe6ef]" : ""
          }`}
        >
          <ChevronDown
            className={`h-4 w-4 text-muted transition-transform ${
              isOpen ? "rotate-180" : ""
            }`}
            strokeWidth={2}
          />
        </span>
      </button>

      {isOpen && (
        <ul className="bg-background py-1">
          {item.flyout!.map((link) => (
            <li key={link.label}>
              <Link
                href={link.href}
                className="block py-2.5 pl-10 pr-4 text-sm font-normal text-foreground"
                onClick={onNavigate}
              >
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}