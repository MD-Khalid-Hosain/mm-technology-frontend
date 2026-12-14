"use client";

import { startTransition, useActionState, useEffect, useMemo, useRef, useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, ExternalLink, Save, Sparkles, Trash2 } from "lucide-react";
import { bulkProducts, saveProduct } from "@/app/admin/(panel)/products/actions";
import { AdminCard } from "@/components/admin/ui/AdminCard";
import { stockStatusOptions } from "@/components/admin/ui/Badge";
import { Button, ButtonLink } from "@/components/admin/ui/Button";
import { useConfirm } from "@/components/admin/ui/ConfirmDialog";
import { Checkbox, Select, Switch, Textarea, TextInput } from "@/components/admin/ui/fields";
import { ImageUploader, type UploadImage } from "@/components/admin/ui/ImageUploader";
import { RichTextEditor } from "@/components/admin/ui/RichTextEditor";
import { SearchableSelect } from "@/components/admin/ui/SearchableSelect";
import { useToast } from "@/components/admin/ui/Toast";
import { cx } from "@/components/admin/ui/cx";
import { MAX_IMAGE_MB, MAX_PRODUCT_IMAGES, PRODUCT_SECTIONS, slugify } from "@/lib/admin-product-fields";
import { defaultMetaDescription, defaultSeoHtml, fillSeoText } from "@/lib/product-seo";
import { formatBdt } from "@/lib/format";
import type {
  AdminBrandOption,
  AdminCategoryOption,
  AdminProduct,
  ProductFormState,
  SpecTemplate,
} from "@/types/admin-product";
import { AttributesEditor, FaqEditor, toEditableAttributes, toEditableFaqs } from "./ListEditors";
import { SeoListingEditor } from "@/components/admin/ui/SeoListingEditor";
import { SpecificationsEditor, toEditableGroups, toSpecGroups } from "./SpecificationsEditor";

type Props = {
  /** null on the Add Product page. */
  product: AdminProduct | null;
  brands: AdminBrandOption[];
  categories: AdminCategoryOption[];
  templates: SpecTemplate[];
};

const imageName = (url: string, index: number) =>
  url.startsWith("data:") ? `Image ${index + 1}` : decodeURIComponent(url.split("/").pop() || `Image ${index + 1}`);

const dateTime = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  timeZone: "Asia/Dhaka",
});

/** Mobile order of the cards (one column); from xl the two columns keep DOM order. */
const ORDER = ["", "order-1", "order-2", "order-3", "order-4", "order-5", "order-6", "order-7", "order-8", "order-9", "order-10", "order-11", "order-12"];

/** Fields the search preview needs. Brand is set by its dropdown; the rest are read from the form as it changes. */
type ListingFields = { brandId: string; warranty: string; stockStatus: AdminProduct["stockStatus"]; highlights: string };

function readListingFields(form: HTMLFormElement): Omit<ListingFields, "brandId"> {
  const value = (name: string) => (form.elements.namedItem(name) as HTMLInputElement | null)?.value ?? "";
  return {
    warranty: value("warranty"),
    stockStatus: (value("stock_status") || "in_stock") as ListingFields["stockStatus"],
    highlights: value("highlights_text"),
  };
}
const order = (n: number) => cx(ORDER[n], "xl:order-none");

/** Add / edit product. Rich parts (images, specs, FAQs…) live in state and post as JSON. */
export function ProductForm({ product, brands, categories, templates }: Props) {
  const router = useRouter();
  const toast = useToast();
  const confirm = useConfirm();
  const formRef = useRef<HTMLFormElement>(null);

  const [state, formAction, saving] = useActionState<ProductFormState, FormData>(
    saveProduct.bind(null, product?.id ?? null),
    {},
  );
  const [deleting, startDelete] = useTransition();
  const [dirty, setDirty] = useState(false);

  const [name, setName] = useState(product?.name ?? "");
  const [slug, setSlug] = useState(product?.slug ?? "");
  const [slugEdited, setSlugEdited] = useState(Boolean(product));
  const [price, setPrice] = useState(product ? String(product.price) : "");
  const [originalPrice, setOriginalPrice] = useState(product ? String(product.originalPrice) : "");
  const [categoryId, setCategoryId] = useState(product?.categoryId ?? "");
  const [images, setImages] = useState<UploadImage[]>(
    () => product?.images.map((image, i) => ({ id: image.id, url: image.url, name: imageName(image.url, i) })) ?? [],
  );
  const [specs, setSpecs] = useState(() => toEditableGroups(product?.specifications ?? []));
  const [attributes, setAttributes] = useState(() => toEditableAttributes(product?.attributes ?? {}));
  const [description, setDescription] = useState(product?.description ?? "");
  const [seoContent, setSeoContent] = useState(product?.seoContent ?? "");
  // Bumped to load new content into the SEO editor ("Insert default text").
  const [seoVersion, setSeoVersion] = useState(0);
  const [faqs, setFaqs] = useState(() => toEditableFaqs(product?.faqs ?? []));
  const [metaTitle, setMetaTitle] = useState(product?.metaTitle ?? "");
  const [metaDescription, setMetaDescription] = useState(product?.metaDescription ?? "");
  const [listing, setListing] = useState<ListingFields>(() => ({
    brandId: product?.brandId ?? "",
    warranty: product?.warranty ?? "",
    stockStatus: product?.stockStatus ?? "in_stock",
    highlights: product?.highlights.join("\n") ?? "",
  }));

  const change = <T,>(setter: (value: T) => void) => (value: T) => {
    setter(value);
    setDirty(true);
  };

  const effectiveSlug = slugEdited ? slug : slugify(name);
  const category = categories.find((c) => c.id === categoryId);
  const categoryOptions = useMemo(() => categories.map((c) => ({ value: c.id, label: c.label })), [categories]);
  const brandOptions = useMemo(() => brands.map((brand) => ({ value: brand.id, label: brand.name })), [brands]);
  const errors = state.errors ?? {};

  const priceNumber = Number(price.replace(/,/g, ""));
  const originalNumber = Number(originalPrice.replace(/,/g, ""));
  const discount = priceNumber > 0 && originalNumber > priceNumber ? originalNumber - priceNumber : 0;
  const seoValues = {
    name,
    brand: brands.find((brand) => brand.id === listing.brandId)?.name ?? "",
    price: priceNumber || 0,
    originalPrice: originalNumber || 0,
    warranty: listing.warranty.trim() || undefined,
    stockStatus: listing.stockStatus,
    year: new Date().getFullYear(),
    highlights: listing.highlights.split("\n").map((line) => line.trim()).filter(Boolean),
  };

  // Warn before leaving the page (reload, close tab) with unsaved changes.
  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  // After a save: toast and back to the list. After errors: bring the first one into view.
  const handled = useRef<ProductFormState | null>(null);
  useEffect(() => {
    if (handled.current === state) return;
    handled.current = state;
    if (state.savedAt) {
      toast.success(product ? "Changes saved" : "Product created", name);
      router.push("/admin/products");
      return;
    }
    if (state.errors || state.message) {
      // First field or section with an error; the summary at the top only when there is none.
      const target =
        formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"], [data-form-error]') ??
        document.getElementById("product-form-alert");
      target?.scrollIntoView({ block: "center", behavior: "smooth" });
      target?.focus({ preventScroll: true });
    }
  }, [state, product, name, router, toast]);

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    form.set("slug", effectiveSlug);
    form.set("highlights", JSON.stringify(String(form.get("highlights_text") ?? "").split("\n")));
    form.delete("highlights_text");
    form.set("attributes", JSON.stringify(attributes.map((row) => ({ key: row.name, value: row.value }))));
    form.set("specifications", JSON.stringify(toSpecGroups(specs)));
    form.set("description", description);
    form.set("seo_content", seoContent);
    form.set("faqs", JSON.stringify(faqs.map(({ question, answer }) => ({ question, answer }))));
    const files: File[] = [];
    form.set(
      "image_order",
      JSON.stringify(
        images.map((image) => {
          if (image.file) {
            files.push(image.file);
            return { new: files.length - 1 };
          }
          return { existing: image.id };
        }),
      ),
    );
    form.delete("new_images");
    files.forEach((file) => form.append("new_images", file, file.name));
    startTransition(() => formAction(form));
  };

  const insertDefaultSeo = async () => {
    if (
      seoContent &&
      !(await confirm({
        title: "Replace the current text?",
        description: "The standard price text will replace what is in the editor.",
        confirmLabel: "Replace",
      }))
    ) {
      return;
    }
    const warranty = (formRef.current?.elements.namedItem("warranty") as HTMLInputElement | null)?.value.trim();
    setSeoContent(
      defaultSeoHtml({
        hasDiscount: discount > 0,
        hasWarranty: Boolean(warranty),
        category: category ? { name: category.name, path: category.path } : undefined,
      }),
    );
    setSeoVersion((version) => version + 1);
    setDirty(true);
  };

  const onDelete = async () => {
    if (!product) return;
    const ok = await confirm({
      title: "Delete this product?",
      description: `“${product.name}” will be removed from the store and the admin. This can't be undone.`,
      confirmLabel: "Delete",
      danger: true,
    });
    if (!ok) return;
    startDelete(async () => {
      const result = await bulkProducts({ action: "delete", ids: [product.id] });
      if (result.ok) {
        toast.success("Product deleted", product.name);
        router.push("/admin/products");
      } else {
        toast.error("Could not delete", result.message);
      }
    });
  };

  return (
    <form
      ref={formRef}
      onSubmit={onSubmit}
      onChange={(event) => {
        setDirty(true);
        const fields = readListingFields(event.currentTarget);
        setListing((current) => ({ ...current, ...fields }));
      }}
      noValidate
    >
      {state.message && !state.savedAt ? (
        <p
          id="product-form-alert"
          role="alert"
          tabIndex={-1}
          className="mb-6 flex items-start gap-2 rounded-lg border border-danger/25 bg-danger/5 px-4 py-3 text-sm font-medium text-danger outline-none"
        >
          <AlertCircle className="mt-px h-4 w-4 shrink-0" strokeWidth={2.25} aria-hidden />
          {state.message}
        </p>
      ) : null}

      <div className="flex flex-col gap-6 xl:grid xl:grid-cols-[minmax(0,1fr)_21rem] xl:items-start">
        {/* Main column */}
        <div className="contents xl:flex xl:flex-col xl:gap-6">
          <AdminCard title="Basic information" className={order(1)}>
            <div className="grid gap-4">
              <TextInput
                id="name"
                name="name"
                label="Product name"
                required
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="e.g. ASUS Vivobook 15 X1504VA Core i5 13th Gen 15.6″ FHD Laptop"
                maxLength={200}
                error={errors.name}
              />
              <TextInput
                id="slug"
                name="slug"
                label="Store URL"
                prefix="/"
                value={effectiveSlug}
                onChange={(event) => {
                  setSlugEdited(true);
                  setSlug(event.target.value.toLowerCase().replace(/\s+/g, "-"));
                }}
                spellCheck={false}
                error={errors.slug}
                hint={
                  slugEdited && !product ? (
                    <button
                      type="button"
                      className="font-medium text-primary hover:underline"
                      onClick={() => {
                        setSlugEdited(false);
                        setDirty(true);
                      }}
                    >
                      Generate from the name again
                    </button>
                  ) : (
                    "Made from the name. Changing it later breaks old links to this product."
                  )
                }
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <SearchableSelect
                  id="brand_id"
                  name="brand_id"
                  label="Brand"
                  required
                  placeholder="Select a brand"
                  searchPlaceholder="Search brands…"
                  emptyText="No brand matches"
                  value={listing.brandId}
                  onChange={change((brandId: string) => setListing((current) => ({ ...current, brandId })))}
                  options={brandOptions}
                  error={errors.brand_id}
                />
                <SearchableSelect
                  id="category_id"
                  name="category_id"
                  label="Category"
                  required
                  placeholder="Select a category"
                  searchPlaceholder="Search categories…"
                  emptyText="No category matches"
                  value={categoryId}
                  onChange={change(setCategoryId)}
                  options={categoryOptions}
                  error={errors.category_id}
                  hint="Choose the most specific category."
                />
              </div>
              <Textarea
                id="highlights_text"
                name="highlights_text"
                label="Key features"
                rows={5}
                defaultValue={product?.highlights.join("\n")}
                placeholder={"Intel Core i5-1335U 10-Core Processor\n8GB DDR4 RAM, 512GB NVMe SSD\n15.6″ FHD (1920×1080) Display"}
                hint="One per line. Shown on product cards and beside the product photos."
                error={errors.highlights}
              />
            </div>
          </AdminCard>

          <AdminCard
            title="Images"
            description={`Up to ${MAX_PRODUCT_IMAGES} images. The first is the main photo on cards and the product page.`}
            className={order(5)}
          >
            <ImageUploader
              label="Product images"
              defaultImages={images}
              max={MAX_PRODUCT_IMAGES}
              maxSizeMb={MAX_IMAGE_MB}
              onChange={change(setImages)}
              error={errors.images ?? errors.image_order ?? errors.new_images}
            />
          </AdminCard>

          <AdminCard
            title="Specifications"
            description="Groups such as Processor or Display, each with label and value rows, shown in the product page Specification table."
            className={order(6)}
          >
            <SpecificationsEditor
              groups={specs}
              onChange={change(setSpecs)}
              templates={templates}
              categoryPath={category?.path}
              error={errors.specifications}
            />
          </AdminCard>

          <AdminCard title="Description" description="The Description section of the product page." className={order(7)}>
            <RichTextEditor
              id="description"
              label="Product description"
              hideLabel
              value={description}
              onChange={change(setDescription)}
              placeholder="Describe the product: who it is for, what makes it good, what is in the box…"
              error={errors.description}
              minHeight="14rem"
            />
          </AdminCard>

          <AdminCard title="Questions & answers" description="Shown in the FAQ section of the product page." className={order(8)}>
            <FaqEditor faqs={faqs} onChange={change(setFaqs)} error={errors.faqs} />
          </AdminCard>

          <AdminCard
            title="Price & SEO text"
            description="The box at the bottom of the product page. Leave it empty to show the standard text."
            className={order(9)}
          >
            <RichTextEditor
              key={seoVersion}
              id="seo_content"
              label="Price & SEO text"
              hideLabel
              value={seoContent}
              onChange={change(setSeoContent)}
              headingLevels={[2, 3]}
              placeholder="Empty: the store shows “What is the … Price in Bangladesh …?” with the current price."
              error={errors.seo_content}
              minHeight="9rem"
              toolbarExtra={
                <Button size="sm" variant="ghost" icon={Sparkles} onClick={insertDefaultSeo} className="h-8 px-2 text-primary">
                  Insert default text
                </Button>
              }
              hint={
                <>
                  Placeholders are filled in on the store, so the text stays current:{" "}
                  {["{price}", "{regular_price}", "{stock}", "{year}", "{name}", "{brand}", "{warranty}"].map((token, i) => (
                    <span key={token}>
                      {i > 0 ? " " : null}
                      <code className="rounded bg-background px-1 py-0.5 font-mono text-[11px] text-foreground">{token}</code>
                    </span>
                  ))}
                </>
              }
            />
          </AdminCard>

          <AdminCard
            title="Search engine listing"
            description="How this product appears in Google results. Leave empty to use the defaults shown in the preview."
            className={order(10)}
          >
            <SeoListingEditor
              title={metaTitle}
              description={metaDescription}
              onTitleChange={setMetaTitle}
              onDescriptionChange={setMetaDescription}
              fill={(text) => fillSeoText(text, seoValues)}
              defaultTitle={name.trim()}
              defaultDescription={name.trim() ? defaultMetaDescription(seoValues) : ""}
              path={effectiveSlug}
              defaultTitleLabel="the product name"
              descriptionPlaceholder="Empty: made from the price, key features, stock and warranty."
              errors={errors}
            />
          </AdminCard>

          <AdminCard
            title="Filter values"
            description="Power the category filters and PC Builder compatibility, e.g. processor = Intel Core i5, socket = LGA1700."
            className={order(11)}
          >
            <AttributesEditor rows={attributes} onChange={change(setAttributes)} error={errors.attributes} />
          </AdminCard>
        </div>

        {/* Side column */}
        <div className="contents xl:flex xl:flex-col xl:gap-6">
          <AdminCard title="Visibility" className={order(2)}>
            <div className="grid gap-4">
              <Switch
                id="is_active"
                name="is_active"
                label="Published"
                description="Off keeps it as a draft, hidden from the store."
                defaultChecked={product?.isActive ?? true}
              />
              <fieldset>
                <legend className="mb-2 text-sm font-semibold text-foreground">Home page sections</legend>
                <div className="grid grid-cols-2 gap-2.5">
                  {PRODUCT_SECTIONS.map((section) => (
                    <Checkbox
                      key={section.value}
                      id={`section-${section.value}`}
                      name="sections"
                      value={section.value}
                      label={section.label}
                      defaultChecked={product?.sections.includes(section.value)}
                    />
                  ))}
                </div>
              </fieldset>
              {product ? (
                <p className="border-t border-border pt-3 text-xs text-muted">
                  Last updated {dateTime.format(new Date(product.updatedAt))}
                </p>
              ) : null}
            </div>
          </AdminCard>

          <AdminCard title="Pricing" className={order(3)}>
            <div className="grid gap-4">
              <TextInput
                id="price"
                name="price"
                label="Selling price"
                prefix="৳"
                inputMode="numeric"
                required
                value={price}
                onChange={(event) => setPrice(event.target.value.replace(/[^\d,]/g, ""))}
                placeholder="0"
                error={errors.price}
              />
              <TextInput
                id="original_price"
                name="original_price"
                label="Regular price"
                prefix="৳"
                inputMode="numeric"
                value={originalPrice}
                onChange={(event) => setOriginalPrice(event.target.value.replace(/[^\d,]/g, ""))}
                placeholder="Same as selling price"
                error={errors.original_price}
                hint="Higher than the selling price shows a crossed-out price and discount."
              />
              {discount > 0 ? (
                <p className="rounded-md bg-success/10 px-3 py-2 text-sm font-medium text-success">
                  Customers save {formatBdt(discount)} ({Math.round((discount / originalNumber) * 100)}% off)
                </p>
              ) : null}
            </div>
          </AdminCard>

          <AdminCard title="Inventory" className={order(4)}>
            <div className="grid gap-4">
              <div className="grid grid-cols-2 gap-3">
                <Select
                  id="stock_status"
                  name="stock_status"
                  label="Stock status"
                  required
                  defaultValue={product?.stockStatus ?? "in_stock"}
                  options={stockStatusOptions}
                  error={errors.stock_status}
                />
                <TextInput
                  id="stock_quantity"
                  name="stock_quantity"
                  label="Quantity"
                  inputMode="numeric"
                  defaultValue={product?.stockQuantity ?? ""}
                  placeholder="Not tracked"
                  error={errors.stock_quantity}
                />
              </div>
              <div>
                <p className="text-sm font-medium text-foreground" id="product-id-label">
                  Product ID
                </p>
                <p
                  aria-labelledby="product-id-label"
                  className="mt-1.5 flex h-10 items-center rounded-md border border-border bg-background px-3 font-mono text-sm text-foreground"
                >
                  {product?.code ?? <span className="font-sans text-muted">Assigned when you save (MMT…)</span>}
                </p>
                <p className="mt-1.5 text-xs text-muted">Automatic and permanent. Customers see it on the product page.</p>
              </div>
              <TextInput
                id="sku"
                name="sku"
                label="SKU"
                defaultValue={product?.sku}
                maxLength={60}
                spellCheck={false}
                placeholder="Generated when empty"
                hint="Leave empty to generate one from the category, brand and number (e.g. LAP-ASUS-1001), or enter the manufacturer's part number."
                error={errors.sku}
              />
              <TextInput id="model" name="model" label="Model" defaultValue={product?.model} error={errors.model} />
              <TextInput
                id="warranty"
                name="warranty"
                label="Warranty"
                defaultValue={product?.warranty}
                placeholder="e.g. 2 Years"
                error={errors.warranty}
              />
              <TextInput
                id="promo_label"
                name="promo_label"
                label="Offer badge"
                defaultValue={product?.promoLabel}
                maxLength={40}
                placeholder="e.g. Free Delivery"
                hint="Optional. Shown after the Save badge on product cards and in Quick Overview. Keep it short."
                error={errors.promo_label}
              />
            </div>
          </AdminCard>

          {product ? (
            <AdminCard title="Danger zone" className={cx(order(12), "border-danger/25")}>
              <p className="text-sm text-muted">Deleting removes the product from the store. Past orders keep their copy.</p>
              <Button variant="secondary" icon={Trash2} loading={deleting} onClick={onDelete} className="mt-3 hover:border-danger hover:text-danger">
                Delete product
              </Button>
            </AdminCard>
          ) : null}
        </div>
      </div>

      {/* Save bar */}
      <div className="sticky bottom-0 z-20 -mx-4 mt-6 flex flex-wrap items-center gap-3 border-t border-border bg-white/95 px-4 py-3 shadow-[0_-4px_12px_rgb(9_43_80/0.06)] backdrop-blur sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
        <p className="mr-auto text-sm text-muted" aria-live="polite">
          {saving ? "Saving…" : dirty ? (
            <span className="inline-flex items-center gap-1.5 font-medium text-[#8a6400]">
              <span className="h-2 w-2 rounded-full bg-brand-gold" aria-hidden />
              Unsaved changes
            </span>
          ) : product ? (
            "No changes"
          ) : (
            "New product"
          )}
        </p>
        {product ? (
          <ButtonLink href={`/${product.slug}`} target="_blank" variant="ghost" icon={ExternalLink} className="max-sm:hidden">
            View in store
          </ButtonLink>
        ) : null}
        <ButtonLink href="/admin/products" variant="secondary">
          Cancel
        </ButtonLink>
        <Button type="submit" icon={Save} loading={saving} disabled={deleting}>
          {product ? "Save Changes" : "Save Product"}
        </Button>
      </div>
    </form>
  );
}
