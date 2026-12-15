import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { PromoCodeForm } from "@/components/admin/promos/PromoCodeForm";
import { PageHeader } from "@/components/admin/ui/PageHeader";
import { FormSkeleton } from "@/components/admin/ui/Skeletons";
import { requireAdmin } from "@/lib/api/admin-auth";
import { getAdminPromo } from "@/lib/api/admin-promos";

export const metadata: Metadata = {
  title: "Edit Promo Code",
};

export default function EditPromoCodePage({ params }: PageProps<"/admin/promo-codes/[id]/edit">) {
  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        title="Edit Promo Code"
        breadcrumbs={[
          { label: "Dashboard", href: "/admin" },
          { label: "Promo Codes", href: "/admin/promo-codes" },
          { label: "Edit Promo Code" },
        ]}
      />
      <Suspense fallback={<FormSkeleton />}>
        <EditPromo params={params} />
      </Suspense>
    </div>
  );
}

async function EditPromo({ params }: { params: PageProps<"/admin/promo-codes/[id]/edit">["params"] }) {
  const { id } = await params;
  const { token } = await requireAdmin(`/admin/promo-codes/${encodeURIComponent(id)}/edit`);
  const promo = await getAdminPromo(token, id);
  if (!promo) {
    notFound();
  }
  return <PromoCodeForm promo={promo} />;
}
