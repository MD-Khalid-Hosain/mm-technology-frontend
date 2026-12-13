import type { Metadata } from "next";
import { Suspense } from "react";
import { AlertTriangle } from "lucide-react";
import { AddBrandButton, BrandDialogProvider } from "@/components/admin/catalog/BrandDialog";
import { BrandsTable } from "@/components/admin/catalog/BrandsTable";
import { AdminCard } from "@/components/admin/ui/AdminCard";
import { AdminEmptyState } from "@/components/admin/ui/AdminEmptyState";
import { PageHeader } from "@/components/admin/ui/PageHeader";
import { TableSkeleton } from "@/components/admin/ui/Skeletons";
import { requireAdmin } from "@/lib/api/admin-auth";
import { AdminApiError, listAdminBrands } from "@/lib/api/admin-catalog";
import type { AdminBrandQuery } from "@/types/admin-catalog";

export const metadata: Metadata = {
  title: "Brands",
};

const PER_PAGE = [10, 20, 50, 100];

export default function BrandsPage({ searchParams }: PageProps<"/admin/brands">) {
  return (
    <div className="mx-auto max-w-7xl">
      <BrandDialogProvider>
        <PageHeader
          title="Brands"
          description="Brands products can belong to; customers filter category pages by them."
          breadcrumbs={[{ label: "Dashboard", href: "/admin" }, { label: "Brands" }]}
          actions={<AddBrandButton />}
        />
        <AdminCard padded={false}>
          <Suspense fallback={<TableSkeleton />}>
            <BrandList searchParams={searchParams} />
          </Suspense>
        </AdminCard>
      </BrandDialogProvider>
    </div>
  );
}

const one = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? "";

async function BrandList({ searchParams }: { searchParams: PageProps<"/admin/brands">["searchParams"] }) {
  const { token } = await requireAdmin("/admin/brands");
  const params = await searchParams;
  const perPage = Number(one(params.per_page));
  const query: AdminBrandQuery = {
    q: one(params.q).trim().slice(0, 100),
    sort: one(params.sort),
    page: Math.max(1, Number(one(params.page)) || 1),
    perPage: PER_PAGE.includes(perPage) ? perPage : 20,
  };

  let list: Awaited<ReturnType<typeof listAdminBrands>>;
  try {
    list = await listAdminBrands(token, query);
  } catch (error) {
    console.error(error);
    return (
      <AdminEmptyState
        icon={AlertTriangle}
        title="Could not load brands"
        description={error instanceof AdminApiError ? error.message : "The server did not respond. Reload the page to try again."}
      />
    );
  }
  return <BrandsTable rows={list.data} meta={list.meta} filtered={Boolean(query.q)} />;
}
