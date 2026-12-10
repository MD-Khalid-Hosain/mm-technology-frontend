"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut } from "lucide-react";
import { logout } from "@/app/(store)/user/actions";
import { accountNav, isAccountNavActive } from "@/lib/account-nav";

/** Account navigation: sidebar card from lg, scrollable tab strip below. */
export function AccountSidebar() {
  return (
    <nav aria-label="My account" className="min-w-0 lg:sticky lg:top-[96px] xl:top-[140px]">
      {/* The path is request data on these dynamic pages: render unhighlighted, then stream it in. */}
      <Suspense fallback={<NavBody pathname={null} />}>
        <CurrentNavBody />
      </Suspense>
    </nav>
  );
}

function CurrentNavBody() {
  return <NavBody pathname={usePathname()} />;
}

function NavBody({ pathname }: { pathname: string | null }) {
  return (
    <>
      {/* Desktop card */}
      <div className="hidden rounded-lg border border-border bg-white p-3 shadow-sm lg:block">
        <p className="px-3 pb-2 pt-1 text-xs font-semibold uppercase tracking-wider text-muted">Navigation</p>
        <ul className="space-y-0.5">
          {accountNav.map((item) => {
            const active = pathname !== null && isAccountNavActive(item, pathname);
            const Icon = item.icon;
            return (
              <li key={item.id}>
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`flex items-center gap-3 rounded-md border-l-[3px] px-3 py-2.5 text-sm font-medium transition-colors ${
                    active
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-transparent text-foreground hover:bg-background hover:text-primary"
                  }`}
                >
                  <Icon className={`h-4 w-4 shrink-0 ${active ? "text-primary" : "text-navy"}`} strokeWidth={2.25} aria-hidden />
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
        <form action={logout} className="mt-2 border-t border-border pt-2">
          <button
            type="submit"
            className="flex w-full items-center gap-3 rounded-md border-l-[3px] border-transparent px-3 py-2.5 text-left text-sm font-medium text-danger transition-colors hover:bg-danger/5"
          >
            <LogOut className="h-4 w-4 shrink-0" strokeWidth={2.25} aria-hidden />
            Logout
          </button>
        </form>
      </div>

      {/* Mobile / tablet tab strip */}
      <ul className="-mx-3 flex gap-2 overflow-x-auto px-3 pb-1 md:-mx-4 md:px-4 [scrollbar-width:none] lg:hidden">
        {accountNav.map((item) => {
          const active = pathname !== null && isAccountNavActive(item, pathname);
          const Icon = item.icon;
          return (
            <li key={item.id} className="shrink-0">
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex h-10 items-center gap-2 rounded-full border px-4 text-[13px] font-semibold whitespace-nowrap transition-colors ${
                  active
                    ? "border-primary bg-primary text-white"
                    : "border-border bg-white text-foreground hover:border-primary hover:text-primary"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" strokeWidth={2.25} aria-hidden />
                {item.label}
              </Link>
            </li>
          );
        })}
        <li className="shrink-0">
          <form action={logout}>
            <button
              type="submit"
              className="flex h-10 items-center gap-2 rounded-full border border-danger/30 bg-white px-4 text-[13px] font-semibold text-danger"
            >
              <LogOut className="h-4 w-4 shrink-0" strokeWidth={2.25} aria-hidden />
              Logout
            </button>
          </form>
        </li>
      </ul>
    </>
  );
}
