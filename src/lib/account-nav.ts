import { Bell, Gift, KeyRound, Monitor, ShoppingBag, User, Wrench, type LucideIcon } from "lucide-react";

export type AccountNavItem = {
  id: "profile" | "notifications" | "rewards" | "orders" | "builds" | "service" | "password";
  label: string;
  href: string;
  icon: LucideIcon;
  /** Other account pages that highlight this item. */
  alsoActiveOn?: string[];
};

/** "My Account" menu: header dropdown and the account sidebar. */
export const accountNav: AccountNavItem[] = [
  { id: "profile", label: "My Profile", href: "/user/profile", icon: User, alsoActiveOn: ["/user/address"] },
  { id: "notifications", label: "Notifications", href: "/user/notifications", icon: Bell },
  { id: "orders", label: "Order History", href: "/user/orders", icon: ShoppingBag },
  { id: "rewards", label: "Reward Points", href: "/user/reward-points", icon: Gift },
  { id: "builds", label: "Saved PC Builds", href: "/user/pc-builds", icon: Monitor },
  { id: "service", label: "Service Requests", href: "/user/service-requests", icon: Wrench },
  { id: "password", label: "Password", href: "/user/password", icon: KeyRound },
];

export function isAccountNavActive(item: AccountNavItem, pathname: string) {
  return [item.href, ...(item.alsoActiveOn ?? [])].some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );
}

/** "MD Khalid Hosain" → "MK". */
export function initials(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  return (words.slice(0, 2).map((word) => word[0]).join("") || "?").toUpperCase();
}
