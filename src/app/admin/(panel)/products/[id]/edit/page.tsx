import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ProductForm } from "@/components/admin/products/ProductForm";
import { PageHeader } from "@/components/admin/ui/PageHeader";
import { FormSkeleton } from "@/components/admin/ui/Skeletons";
import { requireAdmin } from "@/lib/api/admin-auth";
import { getAdminProduct, getAdminProductOptions, getSpecTemplates } from "@/lib/api/admin-products";

export const metadata: Metadata = {
  title: "Edit Product",
};

export default function EditProductPage({ params }: PageProps<"/admin/products/[id]/edit">) {
  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        title="Edit Product"
        breadcrumbs={[
          { label: "Dashboard", href: "/admin" },
          { label: "Products", href: "/admin/products" },
          { label: "Edit Product" },
        ]}
      />
      <Suspense fallback={<FormSkeleton />}>
        <EditProduct params={params} />
      </Suspense>
    </div>
  );
}

async function EditProduct({ params }: { params: PageProps<"/admin/products/[id]/edit">["params"] }) {
  const { id } = await params;
  const { token } = await requireAdmin(`/admin/products/${id}/edit`);
  const [product, options, templates] = await Promise.all([
    getAdminProduct(token, id),
    getAdminProductOptions(token),
    getSpecTemplates(token),
  ]);
  if (!product) {
    notFound();
  }
  return <ProductForm product={product} brands={options.brands} categories={options.categories} templates={templates} />;
}
