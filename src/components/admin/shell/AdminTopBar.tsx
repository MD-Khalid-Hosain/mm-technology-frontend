import { Suspense } from "react";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { AdminLogo } from "./AdminLogo";
import { AdminMobileNav } from "./AdminMobileNav";
import { AdminNotifications } from "./AdminNotifications";
import { AdminUserMenu, AdminUserMenuSkeleton } from "./AdminUserMenu";

/** White sticky bar above every admin page. */
export function AdminTopBar() {
  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-3 border-b border-border bg-white px-4 sm:px-6">
      <AdminMobileNav />
      <Link href="/admin" className="lg:hidden" aria-label="Admin dashboard">
        <AdminLogo className="h-8 w-auto object-contain" />
      </Link>
      <p className="hidden text-sm font-semibold text-muted lg:block">MM Technology Admin</p>

      <div className="ml-auto flex items-center gap-1 sm:gap-2">
        <Link
          href="/"
          target="_blank"
          aria-label="View store (opens in a new tab)"
          className="hidden h-10 w-10 items-center justify-center rounded-md text-muted transition-colors hover:bg-background hover:text-primary sm:flex"
        >
          <ExternalLink className="h-5 w-5" strokeWidth={2} aria-hidden />
        </Link>
        <AdminNotifications />
        <span className="mx-1 hidden h-8 w-px bg-border sm:block" aria-hidden />
        <Suspense fallback={<AdminUserMenuSkeleton />}>
          <AdminUserMenu />
        </Suspense>
      </div>
    </header>
  );
}
