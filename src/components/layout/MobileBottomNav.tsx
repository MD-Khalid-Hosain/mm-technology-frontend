"use client";

import Link from "next/link";
import {
  Home,
  Menu,
  Monitor,
  Tag,
  UserCircle,
  type LucideIcon,
} from "lucide-react";
import { useMobileNav } from "@/components/layout/mobile-nav-context";

type NavItem = {
  id: string;
  label: string;
  icon: LucideIcon;
  href?: string;
  iconFilled?: boolean;
  highlight?: boolean;
  openMenu?: boolean;
};

const items: NavItem[] = [
  { id: "home", label: "Home", icon: Home, href: "/", iconFilled: true, highlight: true },
  { id: "offers", label: "Offers", icon: Tag, href: "#" },
  { id: "builder", label: "PC Builder", icon: Monitor, href: "#" },
  { id: "account", label: "Account", icon: UserCircle, href: "#" },
  { id: "menu", label: "Menu", icon: Menu, openMenu: true },
];

const itemBase =
  "flex flex-1 flex-col items-center justify-center gap-1 px-0.5 pb-1 pt-1.5 font-[family-name:var(--font-open-sans)] text-[11px] font-bold leading-none text-white";

function BottomIcon({
  icon: Icon,
  filled,
  highlight,
}: {
  icon: LucideIcon;
  filled?: boolean;
  highlight?: boolean;
}) {
  return (
    <Icon
      className={`h-6 w-6 shrink-0 ${highlight ? "text-primary" : "text-white"}`}
      strokeWidth={filled ? 0 : 2}
      fill={filled ? "currentColor" : "none"}
      aria-hidden
    />
  );
}

export function MobileBottomNav() {
  const { menuDrawerOpen, toggleMenuDrawer } = useMobileNav();

  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="fixed bottom-0 left-0 right-0 z-50 bg-navy lg:hidden"
    >
      <ul className="flex h-14 w-full items-stretch justify-around">
        {items.map((item) => {
          const textClass = item.highlight ? "text-primary" : "text-white";

          if (item.openMenu) {
            return (
              <li key={item.id} className="flex min-w-0 flex-1">
                <button
                  type="button"
                  className={`${itemBase} ${textClass} ${
                    menuDrawerOpen ? "bg-white/10" : ""
                  }`}
                  onClick={toggleMenuDrawer}
                  aria-expanded={menuDrawerOpen}
                >
                  <BottomIcon icon={item.icon} />
                  {item.label}
                </button>
              </li>
            );
          }

          return (
            <li key={item.id} className="flex min-w-0 flex-1">
              <Link href={item.href ?? "#"} className={`${itemBase} ${textClass}`}>
                <BottomIcon
                  icon={item.icon}
                  filled={item.iconFilled}
                  highlight={item.highlight}
                />
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}