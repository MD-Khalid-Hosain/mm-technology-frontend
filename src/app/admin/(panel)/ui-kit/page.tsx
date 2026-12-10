import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Download, Inbox, Plus, Save } from "lucide-react";
import { AdminCard } from "@/components/admin/ui/AdminCard";
import { AdminEmptyState } from "@/components/admin/ui/AdminEmptyState";
import { Badge, OrderStatusBadge, PaymentStatusBadge, StockBadge } from "@/components/admin/ui/Badge";
import { Button, ButtonLink } from "@/components/admin/ui/Button";
import { Checkbox, FormSection, Select, Switch, TextInput, Textarea } from "@/components/admin/ui/fields";
import { ImageUploader } from "@/components/admin/ui/ImageUploader";
import { PageHeader } from "@/components/admin/ui/PageHeader";
import { requireAdmin } from "@/lib/api/admin-auth";
import type { OrderStatus, PaymentStatus } from "@/types/account";
import type { StockStatus } from "@/types/product";
import { demoBrands, queryDemoProducts } from "./demo-data";
import { UiKitFeedback } from "./UiKitFeedback";
import { UiKitTable } from "./UiKitTable";

export const metadata: Metadata = {
  title: "UI Kit",
};

/**
 * Development-only gallery of the shared admin components (A0). Every later
 * admin screen is built from these; check changes here at 1280px and 390px.
 */
export default function UiKitPage({ searchParams }: PageProps<"/admin/ui-kit">) {
  return (
    <Suspense fallback={<div className="mx-auto h-96 max-w-7xl animate-pulse rounded-lg bg-white motion-reduce:animate-none" aria-hidden />}>
      <UiKit searchParams={searchParams} />
    </Suspense>
  );
}

const orderStatuses: OrderStatus[] = ["pending", "processing", "shipped", "delivered", "cancelled"];
const paymentStatuses: PaymentStatus[] = ["unpaid", "partial", "paid", "refunded"];
const stockStatuses: StockStatus[] = ["in_stock", "out_of_stock", "pre_order", "upcoming"];

function Group({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="mb-2.5 text-xs font-semibold uppercase tracking-wide text-muted">{label}</p>
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </div>
  );
}

async function UiKit({ searchParams }: { searchParams: PageProps<"/admin/ui-kit">["searchParams"] }) {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }
  await requireAdmin("/admin/ui-kit");
  const table = queryDemoProducts(await searchParams);

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <PageHeader
        title="UI Kit"
        description="Shared admin components. Development only; hidden in production."
        breadcrumbs={[{ label: "Dashboard", href: "/admin" }, { label: "UI Kit" }]}
        actions={
          <>
            <Button variant="secondary" icon={Download}>
              Export
            </Button>
            <ButtonLink href="/admin/ui-kit" icon={Plus}>
              Add Product
            </ButtonLink>
          </>
        }
      />

      <AdminCard title="Buttons" description="Primary for the main action of a page, secondary for the rest, danger for deletes.">
        <div className="space-y-5">
          <Group label="Variants">
            <Button icon={Save}>Save Changes</Button>
            <Button variant="secondary">Cancel</Button>
            <Button variant="danger">Delete</Button>
            <Button variant="ghost">Ghost</Button>
          </Group>
          <Group label="Small · loading · disabled">
            <Button size="sm" icon={Plus}>
              Add
            </Button>
            <Button size="sm" variant="secondary">
              Small
            </Button>
            <Button loading>Saving…</Button>
            <Button disabled>Disabled</Button>
          </Group>
        </div>
      </AdminCard>

      <AdminCard title="Badges" description="Status colours shared by orders, payments and stock.">
        <div className="space-y-5">
          <Group label="Tones">
            <Badge>Neutral</Badge>
            <Badge tone="primary">Primary</Badge>
            <Badge tone="navy">Navy</Badge>
            <Badge tone="success">Success</Badge>
            <Badge tone="warning">Warning</Badge>
            <Badge tone="danger">Danger</Badge>
            <Badge tone="orange">Orange</Badge>
          </Group>
          <Group label="Order status">
            {orderStatuses.map((status) => (
              <OrderStatusBadge key={status} status={status} />
            ))}
          </Group>
          <Group label="Payment status">
            {paymentStatuses.map((status) => (
              <PaymentStatusBadge key={status} status={status} />
            ))}
          </Group>
          <Group label="Stock">
            {stockStatuses.map((status) => (
              <StockBadge key={status} status={status} />
            ))}
          </Group>
        </div>
      </AdminCard>

      <AdminCard
        title="Data table"
        description="Search, filters, sort and page live in the URL and are applied on the server, like the real product list (A1)."
        padded={false}
      >
        <UiKitTable {...table} brands={demoBrands} />
      </AdminCard>

      <AdminCard title="Form controls" description="Two-column sections on large screens, stacked below.">
        <FormSection title="Basic information" description="Name and description shown on the product page.">
          <TextInput id="kit-name" label="Product name" placeholder="e.g. ASUS Vivobook 15" required />
          <div className="grid gap-4 sm:grid-cols-2">
            <TextInput id="kit-price" label="Selling price" prefix="৳" type="number" inputMode="numeric" placeholder="0" required />
            <TextInput id="kit-regular" label="Regular price" prefix="৳" type="number" inputMode="numeric" placeholder="0" hint="Higher than the selling price shows a discount." />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Select
              id="kit-brand"
              label="Brand"
              placeholder="Select a brand"
              options={demoBrands}
            />
            <TextInput id="kit-sku" label="SKU" defaultValue="X1504VA" error="This SKU is already used by another product." />
          </div>
          <Textarea id="kit-summary" label="Short description" placeholder="Key selling points…" />
        </FormSection>
        <FormSection title="Visibility" description="Switches post as on/off form values.">
          <Switch id="kit-active" label="Published" description="Visible on the store and in search." defaultChecked />
          <Switch id="kit-featured" label="Featured" description="Shown in the homepage Featured section." />
          <Checkbox id="kit-emi" label="EMI available" description="Shows the EMI badge on the product page." defaultChecked />
        </FormSection>
        <FormSection title="Images" description="Drag to reorder; the first image is the main photo.">
          <ImageUploader
            label="Product images"
            defaultImages={[
              { id: "demo-1", url: "/images/placeholder-laptop.svg", name: "laptop-front.svg" },
              { id: "demo-2", url: "/images/placeholder-desktop.svg", name: "desktop.svg" },
            ]}
          />
        </FormSection>
      </AdminCard>

      <div className="grid gap-6 lg:grid-cols-2">
        <AdminCard title="Toasts & confirm" description="Feedback after actions, and a check before destructive ones.">
          <UiKitFeedback />
        </AdminCard>
        <AdminCard title="Empty state" padded={false}>
          <AdminEmptyState
            icon={Inbox}
            title="No orders yet"
            description="New orders from the store will appear here."
            action={<Button variant="secondary">Refresh</Button>}
          />
        </AdminCard>
      </div>
    </div>
  );
}
