"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Monitor, Tag, UserCircle, Zap, type LucideIcon } from "lucide-react";
import { useMobileNav } from "@/components/layout/mobile-nav-context";

type NavLinkItem = {
  id: string;
  label: string;
  icon: LucideIcon;
  href: string;
  /** Other paths that highlight this item. */
  alsoActiveOn?: string[];
};

const links: NavLinkItem[] = [
  // Home is reached through the logo in the header.
  { id: "special-offer", label: "Special Offer", icon: Zap, href: "#" },
  { id: "offers", label: "Offers", icon: Tag, href: "#" },
  { id: "builder", label: "PC Builder", icon: Monitor, href: "/pc-builder" },
  { id: "account", label: "Account", icon: UserCircle, href: "/user/profile", alsoActiveOn: ["/user", "/login", "/register"] },
];

/* Icons sit on one line from the top, so a label that wraps on very narrow phones ("Special Offer") keeps them aligned. */
const itemBase =
  "flex flex-1 flex-col items-center justify-start gap-1 px-0.5 pt-2 text-center text-[11px] font-bold leading-none transition-colors max-[379px]:text-[10px]";

/** Active item: Golden Yellow on Deep Navy (8.1:1). */
const tone = (active: boolean) => (active ? "text-brand-gold" : "text-white");

/** Exact match, or a sub-path of one of `paths` (e.g. /register/otp/… for /register). */
function matches(pathname: string, paths: string[]) {
  return paths.some((path) => pathname === path || (path !== "/" && pathname.startsWith(`${path}/`)));
}

export function MobileBottomNav() {
  const { menuDrawerOpen, toggleMenuDrawer } = useMobileNav();

  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="fixed bottom-0 left-0 right-0 z-50 bg-navy xl:hidden"
    >
      <ul className="flex h-14 w-full items-stretch justify-around">
        {/* The path is unknown while prerendering dynamic routes: render without a highlight, then stream it in. */}
        <Suspense fallback={<NavLinks pathname={null} menuDrawerOpen={menuDrawerOpen} />}>
          <CurrentNavLinks menuDrawerOpen={menuDrawerOpen} />
        </Suspense>
        <li className="flex min-w-0 flex-1">
          <button
            type="button"
            className={`${itemBase} ${tone(menuDrawerOpen)} ${menuDrawerOpen ? "bg-white/10" : ""}`}
            onClick={toggleMenuDrawer}
            aria-expanded={menuDrawerOpen}
            aria-controls="mobile-quick-menu"
          >
            <Menu className="h-6 w-6 shrink-0" strokeWidth={2} aria-hidden />
            Menu
          </button>
        </li>
      </ul>
    </nav>
  );
}

function CurrentNavLinks({ menuDrawerOpen }: { menuDrawerOpen: boolean }) {
  return <NavLinks pathname={usePathname()} menuDrawerOpen={menuDrawerOpen} />;
}

function NavLinks({ pathname, menuDrawerOpen }: { pathname: string | null; menuDrawerOpen: boolean }) {
  return links.map(({ id, label, icon: Icon, href, alsoActiveOn = [] }) => {
    const active =
      pathname !== null && href !== "#" && matches(pathname, [href, ...alsoActiveOn]) && !menuDrawerOpen;
    return (
      <li key={id} className="flex min-w-0 flex-1">
        <Link href={href} className={`${itemBase} ${tone(active)}`} aria-current={active ? "page" : undefined}>
          <Icon
            className="h-6 w-6 shrink-0"
            strokeWidth={active ? 0 : 2}
            fill={active ? "currentColor" : "none"}
            aria-hidden
          />
          {label}
        </Link>
      </li>
    );
  });
}
