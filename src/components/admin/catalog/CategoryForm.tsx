"use client";

import { startTransition, useActionState, useEffect, useMemo, useRef, useState, useTransition, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, ExternalLink, Save, Trash2 } from "lucide-react";
import { deleteCategory, saveCategory } from "@/app/admin/(panel)/categories/actions";
import { AdminCard } from "@/components/admin/ui/AdminCard";
import { Button, ButtonLink } from "@/components/admin/ui/Button";
import { useConfirm } from "@/components/admin/ui/ConfirmDialog";
import { Select, Switch, TextInput } from "@/components/admin/ui/fields";
import { RichTextEditor } from "@/components/admin/ui/RichTextEditor";
import { SeoListingEditor } from "@/components/admin/ui/SeoListingEditor";
import { useToast } from "@/components/admin/ui/Toast";
import { cx } from "@/components/admin/ui/cx";
import { CategoryIcon } from "@/components/ui/CategoryIcon";
import { CATEGORY_ICONS, MAX_CATEGORY_NAME } from "@/lib/admin-catalog-fields";
import { slugify } from "@/lib/admin-product-fields";
import { CATEGORY_PLACEHOLDERS, defaultCategoryDescription, defaultCategoryTitle, fillCategoryText } from "@/lib/category-seo";
import type { AdminCategory, AdminCategoryNode, CatalogFormState } from "@/types/admin-catalog";
import type { CategoryIconName } from "@/types/category";

const MAX_DEPTH = 4;

type Props = {
  /** null on the Add Category page. */
  category: AdminCategory | null;
  tree: AdminCategoryNode[];
  /** Pre-selected parent on the Add page (?parent=). */
  defaultParentId?: string | null;
};

type Option = { id: string; label: string; path: string; level: number };

const dateTime = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  timeZone: "Asia/Dhaka",
});

/** Levels from the node down, itself included (a leaf is 1). */
const height = (node: AdminCategoryNode): number => 1 + Math.max(0, ...node.children.map(height));

function findNode(nodes: AdminCategoryNode[], id: string): AdminCategoryNode | null {
  for (const node of nodes) {
    if (node.id === id) return node;
    const found = findNode(node.children, id);
    if (found) return found;
  }
  return null;
}

/** Possible parents: not the category itself or below it, and not so deep that it would pass 4 levels. */
function parentOptions(tree: AdminCategoryNode[], self: AdminCategoryNode | null): Option[] {
  const own = self ? height(self) : 1;
  const out: Option[] = [];
  const walk = (nodes: AdminCategoryNode[], trail: string[], level: number) => {
    for (const node of nodes) {
      if (node.id === self?.id) continue;
      const names = [...trail, node.name];
      if (level + own <= MAX_DEPTH) out.push({ id: node.id, label: names.join(" › "), path: node.path, level });
      walk(node.children, names, level + 1);
    }
  };
  walk(tree, [], 1);
  return out;
}

/** Mobile order of the cards (one column); from xl the two columns keep DOM order. */
const ORDER = ["", "order-1", "order-2", "order-3", "order-4", "order-5", "order-6", "order-7", "order-8"];

/** Placeholder list under both SEO text editors. */
const placeholderHint = (
  <>
    Placeholders are filled in on the store:{" "}
    {CATEGORY_PLACEHOLDERS.map((token, i) => (
      <span key={token}>
        {i > 0 ? " " : null}
        <code className="rounded bg-background px-1 py-0.5 font-mono text-[11px] text-foreground">{token}</code>
      </span>
    ))}
  </>
);
const order = (n: number) => cx(ORDER[n], "xl:order-none");

/** Add / edit category. */
export function CategoryForm({ category, tree, defaultParentId = null }: Props) {
  const router = useRouter();
  const toast = useToast();
  const confirm = useConfirm();
  const formRef = useRef<HTMLFormElement>(null);

  const [state, formAction, saving] = useActionState<CatalogFormState, FormData>(
    saveCategory.bind(null, category?.id ?? null),
    {},
  );
  const [deleting, startDelete] = useTransition();
  const [dirty, setDirty] = useState(false);

  const [name, setName] = useState(category?.name ?? "");
  const [slug, setSlug] = useState(category?.slug ?? "");
  const [slugEdited, setSlugEdited] = useState(Boolean(category));
  const [parentId, setParentId] = useState(category?.parentId ?? defaultParentId ?? "");
  const [intro, setIntro] = useState(category?.description ?? "");
  const [seoContent, setSeoContent] = useState(category?.seoContent ?? "");
  const [metaTitle, setMetaTitle] = useState(category?.metaTitle ?? "");
  const [metaDescription, setMetaDescription] = useState(category?.metaDescription ?? "");
  const [featured, setFeatured] = useState(category?.isFeatured ?? false);
  const [icon, setIcon] = useState<CategoryIconName | "">(category?.icon ?? "");

  const self = useMemo(() => (category ? findNode(tree, category.id) : null), [tree, category]);
  const options = useMemo(() => parentOptions(tree, self), [tree, self]);
  const parent = options.find((option) => option.id === parentId);
  const effectiveSlug = slugEdited ? slug : slugify(name);
  const fullPath = parent ? `${parent.path}/${effectiveSlug}` : effectiveSlug;
  const errors = state.errors ?? {};
  const urlChanged = Boolean(category) && (effectiveSlug !== category?.slug || (parentId || null) !== category?.parentId);
  const descendants = self ? countDescendants(self) : 0;

  const seoValues = {
    name: name.trim(),
    year: new Date().getFullYear(),
    count: category?.stats.count ?? 0,
    minPrice: category?.stats.minPrice ?? 0,
    maxPrice: category?.stats.maxPrice ?? 0,
  };

  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  // After a save: toast and back to the list. After errors: bring the first one into view.
  const handled = useRef<CatalogFormState | null>(null);
  useEffect(() => {
    if (handled.current === state) return;
    handled.current = state;
    if (state.savedAt) {
      toast.success(category ? "Changes saved" : "Category created", name);
      router.push("/admin/categories");
      return;
    }
    if (state.errors || state.message) {
      const target =
        formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"], [data-form-error]') ??
        document.getElementById("category-form-alert");
      target?.scrollIntoView({ block: "center", behavior: "smooth" });
      target?.focus({ preventScroll: true });
    }
  }, [state, category, name, router, toast]);

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    form.set("slug", effectiveSlug);
    form.set("description", intro);
    form.set("seo_content", seoContent);
    startTransition(() => formAction(form));
  };

  const blockers = category
    ? [
        category.childCount ? `${category.childCount} sub-${category.childCount === 1 ? "category" : "categories"}` : "",
        category.productCount ? `${category.productCount} ${category.productCount === 1 ? "product" : "products"}` : "",
      ].filter(Boolean)
    : [];

  const onDelete = async () => {
    if (!category) return;
    const ok = await confirm({
      title: "Delete this category?",
      description: `“${category.name}” will be removed from the menu and its page will stop working. This can't be undone.`,
      confirmLabel: "Delete",
      danger: true,
    });
    if (!ok) return;
    startDelete(async () => {
      const result = await deleteCategory(category.id);
      if (result.ok) {
        toast.success("Category deleted", category.name);
        router.push("/admin/categories");
      } else {
        toast.error("Could not delete", result.message);
      }
    });
  };

  return (
    <form ref={formRef} onSubmit={onSubmit} onChange={() => setDirty(true)} noValidate>
      {state.message && !state.savedAt ? (
        <p
          id="category-form-alert"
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
                label="Category name"
                required
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="e.g. Gaming Laptop"
                maxLength={MAX_CATEGORY_NAME}
                error={errors.name}
              />
              <Select
                id="parent_id"
                name="parent_id"
                label="Parent category"
                value={parentId}
                onChange={(event) => setParentId(event.target.value)}
                options={[{ value: "", label: "None (top level)" }, ...options.map((option) => ({ value: option.id, label: option.label }))]}
                error={errors.parent_id}
                hint={`Top-level categories appear in the main menu. Up to ${MAX_DEPTH} levels.`}
              />
              <TextInput
                id="slug"
                name="slug"
                label="URL name"
                value={effectiveSlug}
                onChange={(event) => {
                  setSlugEdited(true);
                  setSlug(event.target.value.toLowerCase().replace(/\s+/g, "-"));
                }}
                spellCheck={false}
                maxLength={120}
                error={errors.slug}
                hint={
                  <span className="block">
                    <span className="block [overflow-wrap:anywhere]">
                      Store page: <span className="font-medium text-foreground">/{fullPath || "…"}</span>
                    </span>
                    {urlChanged ? (
                      <span className="mt-1 block font-medium text-[#8a6400]">
                        Changing the URL breaks old links to this page
                        {descendants ? ` and its ${descendants} sub-${descendants === 1 ? "category" : "categories"}` : ""}.
                      </span>
                    ) : slugEdited && !category ? (
                      <button
                        type="button"
                        className="mt-1 font-medium text-primary hover:underline"
                        onClick={() => {
                          setSlugEdited(false);
                          setDirty(true);
                        }}
                      >
                        Generate from the name again
                      </button>
                    ) : null}
                  </span>
                }
              />
            </div>
          </AdminCard>

          <AdminCard
            title="Top SEO text"
            description="Shown under the page title, above the products. Long text is cut to about three lines with “Read more”; search engines still read all of it."
            className={order(4)}
          >
            <RichTextEditor
              id="description"
              label="Top SEO text"
              hideLabel
              value={intro}
              onChange={(value) => {
                setIntro(value);
                setDirty(true);
              }}
              headingLevels={[2, 3]}
              placeholder="Empty: “Shop … at MM Technology with prices from … to …”. Put the main keywords in the first sentence."
              error={errors.description}
              minHeight="7rem"
              hint={placeholderHint}
            />
          </AdminCard>

          <AdminCard
            title="Bottom SEO text"
            description="Shown below the products on the category page. Leave empty to show only the price list."
            className={order(5)}
          >
            <RichTextEditor
              id="seo_content"
              label="Bottom SEO text"
              hideLabel
              value={seoContent}
              onChange={(value) => {
                setSeoContent(value);
                setDirty(true);
              }}
              headingLevels={[2, 3]}
              placeholder="e.g. a “Gaming Laptop Price in Bangladesh” heading and a few paragraphs on how to choose…"
              error={errors.seo_content}
              minHeight="10rem"
              hint={placeholderHint}
            />
          </AdminCard>

          <AdminCard
            title="Search engine listing"
            description="How this category appears in Google results. Leave empty to use the defaults shown in the preview."
            className={order(6)}
          >
            <SeoListingEditor
              title={metaTitle}
              description={metaDescription}
              onTitleChange={setMetaTitle}
              onDescriptionChange={setMetaDescription}
              fill={(value) => fillCategoryText(value, seoValues)}
              defaultTitle={seoValues.name ? defaultCategoryTitle(seoValues.name) : ""}
              defaultDescription={seoValues.name ? defaultCategoryDescription(seoValues, intro) : ""}
              path={fullPath}
              defaultTitleLabel="“<name> Price in Bangladesh”"
              descriptionPlaceholder="Empty: the top SEO text, or a line made from the product count and prices."
              errors={errors}
            />
          </AdminCard>
        </div>

        {/* Side column */}
        <div className="contents xl:flex xl:flex-col xl:gap-6">
          <AdminCard title="Visibility" className={order(2)}>
            <Switch
              id="is_active"
              name="is_active"
              label="Shown in store"
              description="Off hides it and its sub-categories from the menu, and its page shows “not found”."
              defaultChecked={category?.isActive ?? true}
            />
          </AdminCard>

          <AdminCard title="Home page" className={order(3)}>
            <div className="grid gap-4">
              <Switch
                id="is_featured"
                name="is_featured"
                label="Show on home page"
                description="Adds a tile to the home page category grid (order it under Categories › Home page tiles)."
                checked={featured}
                onChange={(event) => setFeatured(event.target.checked)}
              />
              {featured ? (
                <fieldset aria-describedby={errors.icon ? "icon-message" : undefined}>
                  <legend className="mb-2 text-sm font-semibold text-foreground">
                    Tile icon<span className="text-danger"> *</span>
                  </legend>
                  <div
                    className={cx("grid grid-cols-6 gap-1.5", errors.icon && "rounded-md ring-1 ring-danger ring-offset-4")}
                    {...(errors.icon ? { "data-form-error": "", tabIndex: -1 } : {})}
                  >
                    {CATEGORY_ICONS.map((option) => (
                      <label
                        key={option.value}
                        title={option.label}
                        className={cx(
                          "flex aspect-square cursor-pointer items-center justify-center rounded-md border bg-white transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primary",
                          icon === option.value ? "border-primary bg-primary/5 ring-1 ring-primary" : "border-border hover:border-primary/50",
                        )}
                      >
                        <input
                          type="radio"
                          name="icon"
                          value={option.value}
                          checked={icon === option.value}
                          onChange={() => setIcon(option.value)}
                          className="sr-only"
                          aria-label={option.label}
                        />
                        <CategoryIcon name={option.value} className="h-5 w-5" />
                      </label>
                    ))}
                  </div>
                  <p className="mt-2 text-xs text-muted" aria-live="polite">
                    {icon ? (
                      <>
                        Selected: <span className="font-medium text-foreground">{CATEGORY_ICONS.find((option) => option.value === icon)?.label}</span>
                      </>
                    ) : (
                      "Pick the icon that best shows the category."
                    )}
                  </p>
                  {errors.icon ? (
                    <p id="icon-message" className="mt-2 text-xs font-medium text-danger">
                      {errors.icon}
                    </p>
                  ) : null}
                </fieldset>
              ) : (
                // Keep the chosen icon when the tile is switched off for a while.
                <input type="hidden" name="icon" value={icon} />
              )}
            </div>
          </AdminCard>

          {category ? (
            <AdminCard title="Summary" className={order(7)}>
              <dl className="grid grid-cols-2 gap-3 text-sm">
                <div className="rounded-md bg-background px-3 py-2">
                  <dt className="text-xs text-muted">Products</dt>
                  <dd className="text-lg font-semibold">{category.stats.count}</dd>
                </div>
                <div className="rounded-md bg-background px-3 py-2">
                  <dt className="text-xs text-muted">Sub-categories</dt>
                  <dd className="text-lg font-semibold">{category.childCount}</dd>
                </div>
              </dl>
              <div className="mt-3 flex flex-col gap-1.5 text-sm">
                <Link href={`/admin/products?category=${encodeURIComponent(category.id)}`} className="font-medium text-primary hover:underline">
                  View its products
                </Link>
                {category.isActive ? (
                  <a href={`/${category.path}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium text-primary hover:underline">
                    Open the store page <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                  </a>
                ) : null}
              </div>
              <p className="mt-3 border-t border-border pt-3 text-xs text-muted">Last updated {dateTime.format(new Date(category.updatedAt))}</p>
            </AdminCard>
          ) : null}

          {category ? (
            <AdminCard title="Danger zone" className={cx(order(8), "border-danger/25")}>
              <p className="text-sm text-muted">
                {blockers.length
                  ? `To delete this category, first move or delete its ${blockers.join(" and ")}.`
                  : "Deleting removes the category from the menu and the store."}
              </p>
              <Button
                variant="secondary"
                icon={Trash2}
                loading={deleting}
                disabled={blockers.length > 0}
                onClick={onDelete}
                className="mt-3 hover:border-danger hover:text-danger"
              >
                Delete category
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
          ) : category ? (
            "No changes"
          ) : (
            "New category"
          )}
        </p>
        <ButtonLink href="/admin/categories" variant="secondary">
          Cancel
        </ButtonLink>
        <Button type="submit" icon={Save} loading={saving} disabled={deleting}>
          {category ? "Save Changes" : "Save Category"}
        </Button>
      </div>
    </form>
  );
}

function countDescendants(node: AdminCategoryNode): number {
  return node.children.reduce((sum, child) => sum + 1 + countDescendants(child), 0);
}
