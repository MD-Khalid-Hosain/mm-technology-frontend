"use client";

import Link from "next/link";
import {
  ArrowLeftRight,
  Flame,
  Heart,
  MapPin,
  Newspaper,
  ShoppingCart,
  Star,
  Tag,
  Wrench,
  X,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { mobileQuickMenuItems } from "@/data/mobileQuickMenu";
import { mobileDrawerViewportClass } from "@/components/layout/mobile-drawer-viewport";
import { useMobileNav } from "@/components/layout/mobile-nav-context";

/** Wider panel on phones; capped on very large narrow viewports. */
const drawerWidthClass = "w-[min(76vw,22rem)]";
const drawerEdgeClass = "right-[min(76vw,22rem)]";

const menuIcons: Record<(typeof mobileQuickMenuItems)[number]["id"], LucideIcon> = {
  wishlist: Heart,
  compare: ArrowLeftRight,
  cart: ShoppingCart,
  featured: Star,
  bestsellers: Flame,
  latest: Zap,
  offers: Tag,
  store: MapPin,
  tools: Wrench,
  blog: Newspaper,
};

export function MobileQuickMenuDrawer() {
  const { menuDrawerOpen, closeMenuDrawer } = useMobileNav();

  return (
    <div
      className={`${mobileDrawerViewportClass} ${
        menuDrawerOpen ? "pointer-events-auto" : "pointer-events-none"
      }`}
      role="dialog"
      aria-modal="true"
      aria-hidden={!menuDrawerOpen}
      aria-label="Quick menu"
    >
      <button
        type="button"
        aria-label="Close menu overlay"
        className={`absolute inset-0 bg-black/55 transition-opacity duration-300 ${
          menuDrawerOpen ? "opacity-100" : "opacity-0"
        }`}
        onClick={closeMenuDrawer}
        tabIndex={menuDrawerOpen ? 0 : -1}
      />

      <button
        type="button"
        aria-label="Close menu"
        className={`absolute ${drawerEdgeClass} top-2 z-[71] flex h-9 w-9 -translate-x-2 items-center justify-center text-white/95 transition-opacity duration-300 hover:text-white ${
          menuDrawerOpen ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
        onClick={closeMenuDrawer}
        tabIndex={menuDrawerOpen ? 0 : -1}
      >
        <X className="h-7 w-7" strokeWidth={1.75} />
      </button>

      <aside
        className={`absolute bottom-0 right-0 top-0 flex ${drawerWidthClass} flex-col border-l border-border bg-white shadow-xl transition-transform duration-300 ease-out ${
          menuDrawerOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <nav
          className="flex-1 overflow-y-auto overscroll-contain pt-2 font-[family-name:var(--font-open-sans)]"
          aria-label="Site menu"
        >
          <ul>
            {mobileQuickMenuItems.map((item) => {
              const Icon = menuIcons[item.id];
              return (
                <li key={item.id} className="border-b border-[#ececec] last:border-b-0">
                  <Link
                    href={item.href}
                    className="flex items-center gap-3 px-5 py-3.5 text-sm font-medium text-[#2d3748]"
                    onClick={closeMenuDrawer}
                  >
                    <Icon
                      className="h-[18px] w-[18px] shrink-0 text-[#4b5563]"
                      strokeWidth={2}
                    />
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </aside>
    </div>
  );
}