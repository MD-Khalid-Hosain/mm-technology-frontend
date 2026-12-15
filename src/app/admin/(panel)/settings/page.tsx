import type { Metadata } from "next";
import { Suspense } from "react";
import { AlertTriangle } from "lucide-react";
import { PaymentMethodsForm, ShippingMethodsForm } from "@/components/admin/settings/CheckoutMethodsForms";
import { AdminCard } from "@/components/admin/ui/AdminCard";
import { AdminEmptyState } from "@/components/admin/ui/AdminEmptyState";
import { PageHeader } from "@/components/admin/ui/PageHeader";
import { requireAdmin } from "@/lib/api/admin-auth";
import { AdminApiError, getAdminSettings } from "@/lib/api/admin-settings";
import type { AdminStoreSettings } from "@/types/admin-settings";

export const metadata: Metadata = {
  title: "Store Settings",
};

export default function SettingsPage() {
  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        title="Store Settings"
        description="The delivery and payment options customers choose from at checkout."
        breadcrumbs={[{ label: "Dashboard", href: "/admin" }, { label: "Store Settings" }]}
      />
      <Suspense fallback={<SettingsSkeleton />}>
        <Settings />
      </Suspense>
    </div>
  );
}

async function Settings() {
  const { token } = await requireAdmin("/admin/settings");
  let settings: AdminStoreSettings;
  try {
    settings = await getAdminSettings(token);
  } catch (error) {
    console.error(error);
    return (
      <AdminCard>
        <AdminEmptyState
          icon={AlertTriangle}
          title="Could not load settings"
          description={error instanceof AdminApiError ? error.message : "The server did not respond. Reload the page to try again."}
        />
      </AdminCard>
    );
  }
  return (
    <div className="grid gap-6">
      <ShippingMethodsForm methods={settings.shippingMethods} />
      <PaymentMethodsForm methods={settings.paymentMethods} />
    </div>
  );
}

function SettingsSkeleton() {
  return (
    <div aria-hidden className="grid animate-pulse gap-6 motion-reduce:animate-none">
      <div className="h-80 rounded-lg border border-border bg-white" />
      <div className="h-64 rounded-lg border border-border bg-white" />
    </div>
  );
}
