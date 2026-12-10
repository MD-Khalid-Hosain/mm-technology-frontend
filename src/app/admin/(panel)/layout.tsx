import type { ReactNode } from "react";
import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { AdminNav } from "@/components/admin/AdminNav";
import { AdminUserMenu, AdminUserMenuSkeleton } from "@/components/admin/AdminUserMenu";
import { BRAND_LOGO_HEIGHT, BRAND_LOGO_SRC, BRAND_LOGO_WIDTH } from "@/lib/site";

function Logo({ className }: { className: string }) {
  return (
    <Image
      src={BRAND_LOGO_SRC}
      alt="MM Technology"
      width={BRAND_LOGO_WIDTH}
      height={BRAND_LOGO_HEIGHT}
      loading="eager"
      sizes="180px"
      className={className}
    />
  );
}

/**
 * Signed-in admin area: sidebar + top bar. Access is checked by src/proxy.ts
 * (cookie present) and by each page with requireAdmin().
 */
export default function AdminPanelLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <div className="flex flex-1 bg-background">
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col bg-navy px-4 py-5 lg:flex">
        <Link href="/admin" className="block rounded-lg bg-white px-3 py-2.5" aria-label="Admin dashboard">
          <Logo className="h-9 w-auto object-contain" />
        </Link>
        <p className="mb-2 mt-6 px-3 text-[11px] font-semibold uppercase tracking-wider text-white/45">Menu</p>
        <AdminNav variant="sidebar" />
        <Link
          href="/"
          target="_blank"
          className="mt-auto flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium text-white/70 transition-colors hover:bg-white/8 hover:text-white"
        >
          <ExternalLink className="h-[18px] w-[18px]" strokeWidth={2} aria-hidden />
          View Store
        </Link>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-border bg-white px-4 sm:px-6">
          <Link href="/admin" className="lg:hidden" aria-label="Admin dashboard">
            <Logo className="h-8 w-auto object-contain" />
          </Link>
          <p className="hidden text-sm font-semibold text-muted lg:block">MM Technology Admin</p>
          <Suspense fallback={<AdminUserMenuSkeleton />}>
            <AdminUserMenu />
          </Suspense>
        </header>
        <div className="overflow-x-auto border-b border-border bg-white px-4 py-2.5 lg:hidden">
          <AdminNav variant="strip" />
        </div>
        <main id="main" className="flex-1 px-4 py-6 sm:px-6">
          {children}
        </main>
      </div>
    </div>
  );
}
