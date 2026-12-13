import type { Metadata } from "next";
import { Suspense } from "react";
import { CategoryForm } from "@/components/admin/catalog/CategoryForm";
import { PageHeader } from "@/components/admin/ui/PageHeader";
import { FormSkeleton } from "@/components/admin/ui/Skeletons";
import { requireAdmin } from "@/lib/api/admin-auth";
import { getAdminCategoryTree } from "@/lib/api/admin-catalog";

export const metadata: Metadata = {
  title: "Add Category",
};

export default function NewCategoryPage({ searchParams }: PageProps<"/admin/categories/new">) {
  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        title="Add Category"
        breadcrumbs={[
          { label: "Dashboard", href: "/admin" },
          { label: "Categories", href: "/admin/categories" },
          { label: "Add Category" },
        ]}
      />
      <Suspense fallback={<FormSkeleton />}>
        <NewCategory searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function NewCategory({ searchParams }: { searchParams: PageProps<"/admin/categories/new">["searchParams"] }) {
  const { token } = await requireAdmin("/admin/categories/new");
  const [{ parent }, tree] = await Promise.all([searchParams, getAdminCategoryTree(token)]);
  return <CategoryForm category={null} tree={tree} defaultParentId={typeof parent === "string" ? parent : null} />;
}
