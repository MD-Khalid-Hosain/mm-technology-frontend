import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { AlertTriangle, FolderPlus } from "lucide-react";
import { CategoryTree } from "@/components/admin/catalog/CategoryTree";
import { FeaturedTiles } from "@/components/admin/catalog/FeaturedTiles";
import { AdminCard } from "@/components/admin/ui/AdminCard";
import { AdminEmptyState } from "@/components/admin/ui/AdminEmptyState";
import { ButtonLink } from "@/components/admin/ui/Button";
import { PageHeader } from "@/components/admin/ui/PageHeader";
import { TableSkeleton } from "@/components/admin/ui/Skeletons";
import { cx } from "@/components/admin/ui/cx";
import { requireAdmin } from "@/lib/api/admin-auth";
import { AdminApiError, getAdminCategoryTree, getAdminFeaturedCategories } from "@/lib/api/admin-catalog";

export const metadata: Metadata = {
  title: "Categories",
};

export default function CategoriesPage({ searchParams }: PageProps<"/admin/categories">) {
  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        title="Categories"
        description="The store menu, category pages and the home page category grid."
        breadcrumbs={[{ label: "Dashboard", href: "/admin" }, { label: "Categories" }]}
        actions={
          <ButtonLink href="/admin/categories/new" icon={FolderPlus}>
            Add Category
          </ButtonLink>
        }
      />
      <AdminCard padded={false}>
        <Suspense fallback={<TableSkeleton />}>
          <CategoriesBody searchParams={searchParams} />
        </Suspense>
      </AdminCard>
    </div>
  );
}

const TABS = [
  { id: "all", label: "All categories", href: "/admin/categories" },
  { id: "home", label: "Home page tiles", href: "/admin/categories?tab=home" },
] as const;

function load(token: string, tab: "all" | "home") {
  return tab === "home"
    ? getAdminFeaturedCategories(token).then((tiles) => ({ tab, tiles }) as const)
    : getAdminCategoryTree(token).then((tree) => ({ tab, tree }) as const);
}

async function CategoriesBody({ searchParams }: { searchParams: PageProps<"/admin/categories">["searchParams"] }) {
  const { token } = await requireAdmin("/admin/categories");
  const tab = (await searchParams).tab === "home" ? "home" : "all";

  let data: Awaited<ReturnType<typeof load>>;
  try {
    data = await load(token, tab);
  } catch (error) {
    console.error(error);
    return (
      <AdminEmptyState
        icon={AlertTriangle}
        title="Could not load categories"
        description={error instanceof AdminApiError ? error.message : "The server did not respond. Reload the page to try again."}
      />
    );
  }

  return (
    <>
      <nav aria-label="Category views" className="flex gap-1 border-b border-border px-3 sm:px-4">
        {TABS.map((item) => (
          <Link
            key={item.id}
            href={item.href}
            aria-current={item.id === tab ? "page" : undefined}
            className={cx(
              "-mb-px border-b-2 px-3 py-3 text-sm font-medium transition-colors",
              item.id === tab ? "border-primary text-primary" : "border-transparent text-muted hover:text-foreground",
            )}
          >
            {item.label}
          </Link>
        ))}
      </nav>
      {data.tab === "home" ? <FeaturedTiles tiles={data.tiles} /> : <CategoryTree tree={data.tree} />}
    </>
  );
}
