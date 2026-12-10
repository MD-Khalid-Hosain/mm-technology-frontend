import {
  Cpu,
  FolderTree,
  LayoutDashboard,
  LayoutTemplate,
  Package,
  Palette,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Tag,
  TicketPercent,
  Users,
  Zap,
  type LucideIcon,
} from "lucide-react";

export type AdminNavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  /** Screen not built yet: shown greyed out with a "Soon" tag instead of linking to a 404. */
  soon?: boolean;
  /** Only listed in development (e.g. the UI Kit). */
  devOnly?: boolean;
};

export type AdminNavGroup = {
  /** Section heading; the first group has none. */
  title?: string;
  items: AdminNavItem[];
};

/**
 * Admin sidebar. When a screen is built, remove its `soon` flag
 * (admin UI plan: A1 products, A2 categories & brands, A3 orders, A4 customers,
 * A5 promotions & homepage, A6 settings, A7 dashboard, A8 staff & roles).
 */
export const adminNavGroups: AdminNavGroup[] = [
  {
    items: [{ label: "Dashboard", href: "/admin", icon: LayoutDashboard }],
  },
  {
    title: "Catalog",
    items: [
      { label: "Products", href: "/admin/products", icon: Package, soon: true },
      { label: "Categories", href: "/admin/categories", icon: FolderTree, soon: true },
      { label: "Brands", href: "/admin/brands", icon: Tag, soon: true },
    ],
  },
  {
    title: "Sales",
    items: [
      { label: "Orders", href: "/admin/orders", icon: ShoppingBag, soon: true },
      { label: "Customers", href: "/admin/customers", icon: Users, soon: true },
    ],
  },
  {
    title: "Marketing",
    items: [
      { label: "Promo Codes", href: "/admin/promo-codes", icon: TicketPercent, soon: true },
      { label: "Flash Sale", href: "/admin/flash-sale", icon: Zap, soon: true },
      { label: "Homepage", href: "/admin/homepage", icon: LayoutTemplate, soon: true },
    ],
  },
  {
    title: "Settings",
    items: [
      { label: "Store Settings", href: "/admin/settings", icon: Settings, soon: true },
      { label: "PC Builder", href: "/admin/pc-builder", icon: Cpu, soon: true },
      { label: "Staff & Roles", href: "/admin/staff", icon: ShieldCheck, soon: true },
    ],
  },
  {
    title: "Developer",
    items: [{ label: "UI Kit", href: "/admin/ui-kit", icon: Palette, devOnly: true }],
  },
];

/** Groups with development-only items removed in production. */
export function visibleAdminNav(): AdminNavGroup[] {
  const dev = process.env.NODE_ENV !== "production";
  return adminNavGroups
    .map((group) => ({ ...group, items: group.items.filter((item) => dev || !item.devOnly) }))
    .filter((group) => group.items.length > 0);
}

/** Dashboard matches only /admin itself; other items also match their sub-pages. */
export function isAdminNavActive(item: AdminNavItem, pathname: string | null): boolean {
  if (!pathname) {
    return false;
  }
  return item.href === "/admin" ? pathname === "/admin" : pathname === item.href || pathname.startsWith(`${item.href}/`);
}
