import type { ReactNode } from "react";
import { AdminProviders } from "@/components/admin/shell/AdminProviders";
import { AdminSidebar } from "@/components/admin/shell/AdminSidebar";
import { AdminTopBar } from "@/components/admin/shell/AdminTopBar";

/**
 * Signed-in admin area: navy sidebar (drawer below lg) + top bar. Access is
 * checked by src/proxy.ts (cookie present) and by each page with requireAdmin().
 */
export default function AdminPanelLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <div className="flex flex-1 bg-background">
      <AdminSidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <AdminTopBar />
        <AdminProviders>
          <main id="main" className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
            {children}
          </main>
        </AdminProviders>
      </div>
    </div>
  );
}
