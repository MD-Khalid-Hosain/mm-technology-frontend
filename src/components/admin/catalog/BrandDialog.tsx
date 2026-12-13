"use client";

import { createContext, startTransition, useActionState, useContext, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { AlertCircle, Plus, Save } from "lucide-react";
import { saveBrand } from "@/app/admin/(panel)/brands/actions";
import { Button } from "@/components/admin/ui/Button";
import { TextInput } from "@/components/admin/ui/fields";
import { useToast } from "@/components/admin/ui/Toast";
import { MAX_BRAND_NAME } from "@/lib/admin-catalog-fields";
import { slugify } from "@/lib/admin-product-fields";
import type { AdminBrand, CatalogFormState } from "@/types/admin-catalog";

type OpenBrandDialog = (brand?: AdminBrand) => void;

const BrandDialogContext = createContext<OpenBrandDialog | null>(null);

/** Holds the add / edit brand dialog for the Brands page; open it with useBrandDialog(). */
export function BrandDialogProvider({ children }: { children: ReactNode }) {
  // undefined = closed, null = new brand.
  const [editing, setEditing] = useState<AdminBrand | null | undefined>(undefined);
  const [version, setVersion] = useState(0);

  const open: OpenBrandDialog = (brand) => {
    setEditing(brand ?? null);
    setVersion((v) => v + 1);
  };

  return (
    <BrandDialogContext.Provider value={open}>
      {children}
      {editing !== undefined ? <BrandDialog key={version} brand={editing} onClose={() => setEditing(undefined)} /> : null}
    </BrandDialogContext.Provider>
  );
}

export function useBrandDialog(): OpenBrandDialog {
  const open = useContext(BrandDialogContext);
  if (!open) throw new Error("useBrandDialog must be used inside <BrandDialogProvider>.");
  return open;
}

/** "Add Brand" button for the page header. */
export function AddBrandButton() {
  const open = useBrandDialog();
  return (
    <Button icon={Plus} onClick={() => open()}>
      Add Brand
    </Button>
  );
}

function BrandDialog({ brand, onClose }: { brand: AdminBrand | null; onClose: () => void }) {
  const toast = useToast();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [state, formAction, saving] = useActionState<CatalogFormState, FormData>(saveBrand.bind(null, brand?.id ?? null), {});
  const [name, setName] = useState(brand?.name ?? "");
  const [slug, setSlug] = useState(brand?.slug ?? "");
  const [slugEdited, setSlugEdited] = useState(Boolean(brand));
  const effectiveSlug = slugEdited ? slug : slugify(name);
  const errors = state.errors ?? {};

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  const handled = useRef<CatalogFormState | null>(null);
  useEffect(() => {
    if (handled.current === state) return;
    handled.current = state;
    if (state.savedAt) {
      toast.success(brand ? "Brand saved" : "Brand added", name);
      dialogRef.current?.close();
      onClose();
    } else if (state.errors) {
      dialogRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
    }
  }, [state, brand, name, onClose, toast]);

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    form.set("slug", effectiveSlug);
    startTransition(() => formAction(form));
  };

  const close = () => {
    if (saving) return;
    dialogRef.current?.close();
    onClose();
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="brand-dialog-title"
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
      className="m-auto w-[min(30rem,calc(100vw-2rem))] rounded-xl border-0 bg-white p-0 text-foreground shadow-2xl backdrop:bg-black/50 open:animate-rise-in"
    >
      <form onSubmit={onSubmit} noValidate className="p-5 sm:p-6">
        <h2 id="brand-dialog-title" className="text-lg font-semibold">
          {brand ? "Edit brand" : "Add brand"}
        </h2>
        {state.message && !state.errors ? (
          <p role="alert" className="mt-3 flex items-start gap-2 rounded-lg border border-danger/25 bg-danger/5 px-3 py-2 text-sm font-medium text-danger">
            <AlertCircle className="mt-px h-4 w-4 shrink-0" aria-hidden />
            {state.message}
          </p>
        ) : null}
        <div className="mt-4 grid gap-4">
          <TextInput
            id="brand-name"
            name="name"
            label="Brand name"
            required
            autoFocus
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={MAX_BRAND_NAME}
            placeholder="e.g. ASUS"
            error={errors.name}
          />
          <TextInput
            id="brand-slug"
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
              <span className="block [overflow-wrap:anywhere]">
                Used in brand filter links, e.g. <span className="font-medium text-foreground">/laptop?brand={effectiveSlug || "asus"}</span>
                {brand && brand.productCount > 0 && effectiveSlug !== brand.slug ? (
                  <span className="mt-1 block font-medium text-[#8a6400]">Saved filter links with the old name stop working.</span>
                ) : null}
              </span>
            }
          />
        </div>
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={close} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" icon={Save} loading={saving}>
            {brand ? "Save Changes" : "Add Brand"}
          </Button>
        </div>
      </form>
    </dialog>
  );
}
