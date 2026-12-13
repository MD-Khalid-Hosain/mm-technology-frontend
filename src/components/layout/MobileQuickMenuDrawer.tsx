"use client";

import Link from "next/link";
import {
  ArrowLeftRight,
  BadgePercent,
  Flame,
  Heart,
  MapPin,
  Newspaper,
  ShoppingCart,
  Star,
  Tag,
  X,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { mobileQuickMenuItems } from "@/data/mobileQuickMenu";
import { mobileDrawerViewportClass } from "@/components/layout/mobile-drawer-viewport";
import { useMobileNav } from "@/components/layout/mobile-nav-context";
import { useDialogFocus } from "@/components/layout/use-dialog-focus";

/** Wider panel on phones; capped on large tablets. */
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
  "special-offer": BadgePercent,
  blog: Newspaper,
};

export function MobileQuickMenuDrawer() {
  const { menuDrawerOpen, closeMenuDrawer } = useMobileNav();
  const dialogRef = useDialogFocus<HTMLDivElement>(menuDrawerOpen, closeMenuDrawer);

  return (
    <div
      ref={dialogRef}
      id="mobile-quick-menu"
      className={`${mobileDrawerViewportClass} ${
        menuDrawerOpen ? "pointer-events-auto" : "pointer-events-none"
      }`}
      role="dialog"
      aria-modal="true"
      aria-label="Quick menu"
      inert={!menuDrawerOpen}
    >
      <div
        aria-hidden
        className={`absolute inset-0 bg-black/55 transition-opacity duration-300 ${
          menuDrawerOpen ? "opacity-100" : "opacity-0"
        }`}
        onClick={closeMenuDrawer}
      />

      <aside
        className={`absolute bottom-0 right-0 top-0 flex ${drawerWidthClass} flex-col border-l border-border bg-white shadow-xl transition-transform duration-300 ease-out motion-reduce:transition-none ${
          menuDrawerOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <nav className="flex-1 overflow-y-auto overscroll-contain pt-2" aria-label="Site menu">
          <ul>
            {mobileQuickMenuItems.map((item) => {
              const Icon = menuIcons[item.id];
              return (
                <li key={item.id} className="border-b border-border last:border-b-0">
                  <Link
                    href={item.href}
                    className="flex items-center gap-3 px-5 py-3.5 text-sm font-medium text-foreground"
                    onClick={closeMenuDrawer}
                  >
                    <Icon className="h-[18px] w-[18px] shrink-0 text-muted" strokeWidth={2} aria-hidden />
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </aside>

      <button
        type="button"
        aria-label="Close quick menu"
        className={`absolute ${drawerEdgeClass} top-2 z-[71] flex h-10 w-10 -translate-x-1 items-center justify-center text-white/95 transition-opacity duration-300 hover:text-white ${
          menuDrawerOpen ? "opacity-100" : "opacity-0"
        }`}
        onClick={closeMenuDrawer}
      >
        <X className="h-7 w-7" strokeWidth={1.75} aria-hidden />
      </button>
    </div>
  );
}
