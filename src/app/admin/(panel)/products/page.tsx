import type { Metadata } from "next";
import { Suspense } from "react";
import { AlertTriangle, Plus } from "lucide-react";
import { ProductsTable } from "@/components/admin/products/ProductsTable";
import { AdminCard } from "@/components/admin/ui/AdminCard";
import { AdminEmptyState } from "@/components/admin/ui/AdminEmptyState";
import { ButtonLink } from "@/components/admin/ui/Button";
import { PageHeader } from "@/components/admin/ui/PageHeader";
import { TableSkeleton } from "@/components/admin/ui/Skeletons";
import { requireAdmin } from "@/lib/api/admin-auth";
import { AdminApiError, getAdminProductOptions, listAdminProducts } from "@/lib/api/admin-products";
import type { AdminProductQuery } from "@/types/admin-product";

export const metadata: Metadata = {
  title: "Products",
};

const PER_PAGE = [10, 20, 50, 100];

export default function ProductsPage({ searchParams }: PageProps<"/admin/products">) {
  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        title="Products"
        description="Everything customers can find and buy in the store."
        breadcrumbs={[{ label: "Dashboard", href: "/admin" }, { label: "Products" }]}
        actions={
          <ButtonLink href="/admin/products/new" icon={Plus}>
            Add Product
          </ButtonLink>
        }
      />
      <AdminCard padded={false}>
        <Suspense fallback={<TableSkeleton />}>
          <ProductList searchParams={searchParams} />
        </Suspense>
      </AdminCard>
    </div>
  );
}

function load(token: string, query: AdminProductQuery) {
  return Promise.all([listAdminProducts(token, query), getAdminProductOptions(token)]);
}

const one = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? "";

async function ProductList({ searchParams }: { searchParams: PageProps<"/admin/products">["searchParams"] }) {
  const { token } = await requireAdmin("/admin/products");
  const params = await searchParams;
  const perPage = Number(one(params.per_page));
  const query: AdminProductQuery = {
    q: one(params.q).trim().slice(0, 100),
    category: one(params.category),
    brand: one(params.brand),
    stock: one(params.stock),
    status: one(params.status),
    sort: one(params.sort),
    page: Math.max(1, Number(one(params.page)) || 1),
    perPage: PER_PAGE.includes(perPage) ? perPage : 20,
  };

  let data: Awaited<ReturnType<typeof load>>;
  try {
    data = await load(token, query);
  } catch (error) {
    console.error(error);
    return (
      <AdminEmptyState
        icon={AlertTriangle}
        title="Could not load products"
        description={error instanceof AdminApiError ? error.message : "The server did not respond. Reload the page to try again."}
      />
    );
  }

  const [list, options] = data;
  return (
    <ProductsTable
      rows={list.data}
      meta={list.meta}
      brands={options.brands.map((brand) => ({ value: brand.id, label: brand.name }))}
      categories={options.categories.map((category) => ({ value: category.id, label: category.label }))}
      filtered={Boolean(query.q || query.category || query.brand || query.stock || query.status)}
    />
  );
}
