import type { Metadata } from "next";
import { Suspense } from "react";
import { ProductForm } from "@/components/admin/products/ProductForm";
import { PageHeader } from "@/components/admin/ui/PageHeader";
import { FormSkeleton } from "@/components/admin/ui/Skeletons";
import { requireAdmin } from "@/lib/api/admin-auth";
import { getAdminProductOptions, getSpecTemplates } from "@/lib/api/admin-products";

export const metadata: Metadata = {
  title: "Add Product",
};

export default function NewProductPage() {
  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        title="Add Product"
        description="Fill in the details customers see on the product page."
        breadcrumbs={[
          { label: "Dashboard", href: "/admin" },
          { label: "Products", href: "/admin/products" },
          { label: "Add Product" },
        ]}
      />
      <Suspense fallback={<FormSkeleton />}>
        <NewProduct />
      </Suspense>
    </div>
  );
}

async function NewProduct() {
  const { token } = await requireAdmin("/admin/products/new");
  const [options, templates] = await Promise.all([getAdminProductOptions(token), getSpecTemplates(token)]);
  return <ProductForm product={null} brands={options.brands} categories={options.categories} templates={templates} />;
}
