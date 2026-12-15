import type { Metadata } from "next";
import { Suspense } from "react";
import { PromoCodeForm } from "@/components/admin/promos/PromoCodeForm";
import { PageHeader } from "@/components/admin/ui/PageHeader";
import { FormSkeleton } from "@/components/admin/ui/Skeletons";
import { requireAdmin } from "@/lib/api/admin-auth";

export const metadata: Metadata = {
  title: "Add Promo Code",
};

export default function NewPromoCodePage() {
  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        title="Add Promo Code"
        breadcrumbs={[
          { label: "Dashboard", href: "/admin" },
          { label: "Promo Codes", href: "/admin/promo-codes" },
          { label: "Add Promo Code" },
        ]}
      />
      <Suspense fallback={<FormSkeleton />}>
        <NewPromo />
      </Suspense>
    </div>
  );
}

async function NewPromo() {
  await requireAdmin("/admin/promo-codes/new");
  return <PromoCodeForm promo={null} />;
}
