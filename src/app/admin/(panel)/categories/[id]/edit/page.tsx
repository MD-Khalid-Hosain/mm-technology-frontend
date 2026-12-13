import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { CategoryForm } from "@/components/admin/catalog/CategoryForm";
import { PageHeader } from "@/components/admin/ui/PageHeader";
import { FormSkeleton } from "@/components/admin/ui/Skeletons";
import { requireAdmin } from "@/lib/api/admin-auth";
import { getAdminCategory, getAdminCategoryTree } from "@/lib/api/admin-catalog";

export const metadata: Metadata = {
  title: "Edit Category",
};

export default function EditCategoryPage({ params }: PageProps<"/admin/categories/[id]/edit">) {
  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        title="Edit Category"
        breadcrumbs={[
          { label: "Dashboard", href: "/admin" },
          { label: "Categories", href: "/admin/categories" },
          { label: "Edit Category" },
        ]}
      />
      <Suspense fallback={<FormSkeleton />}>
        <EditCategory params={params} />
      </Suspense>
    </div>
  );
}

async function EditCategory({ params }: { params: PageProps<"/admin/categories/[id]/edit">["params"] }) {
  const { id } = await params;
  const { token } = await requireAdmin(`/admin/categories/${id}/edit`);
  const [category, tree] = await Promise.all([getAdminCategory(token, id), getAdminCategoryTree(token)]);
  if (!category) {
    notFound();
  }
  return <CategoryForm category={category} tree={tree} />;
}
