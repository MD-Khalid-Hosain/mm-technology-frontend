import { LayoutDashboard, type LucideIcon } from "lucide-react";

export type AdminNavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
};

/**
 * Admin sidebar. Add a module here when its page exists, e.g.
 * { label: "Orders", href: "/admin/orders", icon: ShoppingBag }.
 */
export const adminNav: AdminNavItem[] = [{ label: "Dashboard", href: "/admin", icon: LayoutDashboard }];

/** Dashboard matches only /admin itself; other items also match their sub-pages. */
export function isAdminNavActive(item: AdminNavItem, pathname: string | null): boolean {
  if (!pathname) {
    return false;
  }
  return item.href === "/admin" ? pathname === "/admin" : pathname === item.href || pathname.startsWith(`${item.href}/`);
}
