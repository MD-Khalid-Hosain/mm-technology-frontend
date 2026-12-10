import type { Metadata } from "next";
import { Suspense } from "react";
import { LayoutDashboard } from "lucide-react";
import { PageHeader } from "@/components/admin/ui/PageHeader";
import { requireAdmin } from "@/lib/api/admin-auth";

export const metadata: Metadata = {
  title: "Dashboard",
};

export default function AdminDashboardPage() {
  return (
    <Suspense fallback={<div className="h-48 animate-pulse rounded-lg bg-white motion-reduce:animate-none" aria-hidden />}>
      <Dashboard />
    </Suspense>
  );
}

async function Dashboard() {
  const { admin } = await requireAdmin("/admin");

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader title="Dashboard" description={`Welcome back, ${admin.name}.`} />

      <section className="flex flex-col items-center rounded-lg border border-border bg-white px-6 py-14 text-center shadow-sm">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-primary">
          <LayoutDashboard className="h-7 w-7" strokeWidth={1.75} aria-hidden />
        </span>
        <h2 className="mt-4 text-lg font-semibold">Your admin panel is ready</h2>
        <p className="mt-1 max-w-md text-sm text-muted">
          Orders, products, customers and reports will appear here as each module is connected to the Laravel API.
        </p>
      </section>
    </div>
  );
}
