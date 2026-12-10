"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { adminNav, isAdminNavActive } from "@/lib/admin-nav";

type Variant = "sidebar" | "strip";

const linkClass: Record<Variant, { base: string; active: string; idle: string }> = {
  sidebar: {
    base: "flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors",
    active: "bg-white/12 text-white",
    idle: "text-white/70 hover:bg-white/8 hover:text-white",
  },
  strip: {
    base: "flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors",
    active: "border-primary bg-primary text-white",
    idle: "border-border bg-white text-foreground hover:border-primary hover:text-primary",
  },
};

function NavLinks({ pathname, variant }: { pathname: string | null; variant: Variant }) {
  const styles = linkClass[variant];
  return (
    <ul className={variant === "sidebar" ? "space-y-1" : "flex gap-2"}>
      {adminNav.map((item) => {
        const active = isAdminNavActive(item, pathname);
        const Icon = item.icon;
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`${styles.base} ${active ? styles.active : styles.idle}`}
            >
              <Icon className="h-[18px] w-[18px] shrink-0" strokeWidth={2} aria-hidden />
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function CurrentNavLinks({ variant }: { variant: Variant }) {
  return <NavLinks pathname={usePathname()} variant={variant} />;
}

/** Admin navigation: dark sidebar on desktop, chip strip on small screens. */
export function AdminNav({ variant }: { variant: Variant }) {
  return (
    <nav aria-label="Admin">
      {/* usePathname inside Suspense keeps dynamic admin routes prerenderable. */}
      <Suspense fallback={<NavLinks pathname={null} variant={variant} />}>
        <CurrentNavLinks variant={variant} />
      </Suspense>
    </nav>
  );
}
