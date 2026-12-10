"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, CheckCircle2, Info, RefreshCw, ShoppingCart, Trash2, X } from "lucide-react";
import { saveBuild } from "@/app/(store)/pc-builder/actions";
import { BuildActionsMenu } from "@/components/pc-builder/BuildActionsMenu";
import { BuilderIcon } from "@/components/pc-builder/BuilderIcon";
import { BuildPrintSheet } from "@/components/pc-builder/BuildPrintSheet";
import { downloadBuildImage, quoteDate, type SummaryRow } from "@/components/pc-builder/build-summary";
import { ProductImage } from "@/components/product/ProductImage";
import { buildActions, useBuild } from "@/lib/pc-build-store";
import { chooseHref, compatIssue } from "@/lib/pc-compat";
import { productHref } from "@/lib/catalog";
import { formatBdt } from "@/lib/format";
import { shopActions } from "@/lib/shop-store";
import { BRAND_LOGO_HEIGHT, BRAND_LOGO_SRC, BRAND_LOGO_WIDTH } from "@/lib/site";
import type { BuilderComponent, BuilderGroup, BuilderProduct, BuilderSelection } from "@/types/pc-builder";

type Notice = { tone: "success" | "error" | "info"; text: string };

const noticeStyles: Record<Notice["tone"], { box: string; icon: typeof Info }> = {
  success: { box: "border-success/25 bg-success/5 text-success", icon: CheckCircle2 },
  error: { box: "border-danger/25 bg-danger/5 text-danger", icon: AlertTriangle },
  info: { box: "border-primary/20 bg-primary/5 text-primary", icon: Info },
};

/** Interactive "Build your own PC" page. */
export function PcBuilder({ groups }: { groups: BuilderGroup[] }) {
  const router = useRouter();
  const build = useBuild();
  const [hideEmpty, setHideEmpty] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [printing, setPrinting] = useState(false);

  const components = useMemo(() => groups.flatMap((group) => group.components), [groups]);
  const labelOf = (key: string) => components.find((component) => component.key === key)?.label ?? key;

  const chosen = components
    .map((component) => ({ component, product: build[component.key] }))
    .filter((entry): entry is { component: BuilderComponent; product: BuilderProduct } => Boolean(entry.product));
  const total = chosen.reduce((sum, entry) => sum + entry.product.price, 0);
  const summaryRows: SummaryRow[] = chosen.map(({ component, product }) => ({
    component: component.label,
    product: product.name,
    image: product.image,
    price: product.price,
  }));
  const missingRequired = components.filter((component) => component.required && !build[component.key]);

  // "Download PDF": print the quotation sheet only, then restore the page.
  useEffect(() => {
    if (!printing) {
      return;
    }
    const root = document.documentElement;
    const previousTitle = document.title;
    root.classList.add("print-build");
    document.title = `MM Technology PC Build Quotation - ${quoteDate()}`;
    const finish = () => {
      root.classList.remove("print-build");
      document.title = previousTitle;
      setPrinting(false);
    };
    window.addEventListener("afterprint", finish, { once: true });

    // Print once the logo and product thumbnails have loaded (they would print
    // blank otherwise); a slow or broken image must not block the dialog.
    let cancelled = false;
    const images = [...document.querySelectorAll<HTMLImageElement>("#build-print img")];
    const loaded = Promise.all(images.map((image) => image.decode().catch(() => undefined)));
    const timeout = new Promise((resolve) => setTimeout(resolve, 3000));
    Promise.race([loaded, timeout]).then(() => {
      if (!cancelled) {
        window.print();
      }
    });
    return () => {
      cancelled = true;
      window.removeEventListener("afterprint", finish);
      root.classList.remove("print-build");
      document.title = previousTitle;
    };
  }, [printing]);

  const addToCart = () => {
    if (chosen.length === 0) {
      return;
    }
    for (const { product } of chosen) {
      shopActions.addToCart(product.id);
    }
    const added = `${chosen.length} item${chosen.length === 1 ? "" : "s"} added to your cart.`;
    setNotice(
      missingRequired.length
        ? { tone: "info", text: `${added} Still needed for a complete PC: ${missingRequired.map((c) => c.label).join(", ")}.` }
        : { tone: "success", text: added },
    );
  };

  const save = async () => {
    const result = await saveBuild(chosen.map(({ component, product }) => ({ component: component.key, productId: product.id })));
    if (result.status === "login") {
      // The build stays in this browser, so it is still here after logging in.
      router.push("/login?next=/pc-builder");
      return;
    }
    setNotice({ tone: result.status === "saved" ? "success" : "error", text: result.message });
  };

  const downloadImage = async () => {
    try {
      await downloadBuildImage(summaryRows, total);
      setNotice({ tone: "success", text: "Your build image has been downloaded." });
    } catch {
      setNotice({ tone: "error", text: "We couldn't create the image. Please try again." });
    }
  };

  const clearAll = () => {
    if (chosen.length > 0 && window.confirm("Remove all components from your build?")) {
      buildActions.clear();
      setNotice({ tone: "info", text: "Your build has been cleared." });
    }
  };

  const NoticeIcon = notice ? noticeStyles[notice.tone].icon : null;

  return (
    <>
      <div className="mx-auto max-w-[860px] overflow-hidden rounded-lg border border-border bg-white shadow-[0_8px_24px_rgba(9,43,80,0.06)]">
        <div className="flex flex-col gap-4 border-b border-border px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div>
            <Image
              src={BRAND_LOGO_SRC}
              alt="MM Technology"
              width={BRAND_LOGO_WIDTH}
              height={BRAND_LOGO_HEIGHT}
              sizes="180px"
              className="h-10 w-auto sm:h-11"
              priority
            />
            <h1 className="mt-1.5 text-lg font-bold tracking-tight text-navy sm:text-xl">Build your own PC</h1>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={addToCart}
              disabled={chosen.length === 0}
              className="flex h-10 flex-1 items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-semibold text-white transition-colors hover:bg-navy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:bg-primary/40 sm:flex-none"
            >
              <ShoppingCart className="h-4 w-4" strokeWidth={2.25} aria-hidden />
              Add to Cart
            </button>
            <BuildActionsMenu
              disabled={chosen.length === 0}
              onSave={save}
              onDownloadPdf={() => setPrinting(true)}
              onDownloadImage={downloadImage}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3 sm:px-5">
          <label className="flex cursor-pointer items-center gap-2 text-sm text-foreground">
            <input
              type="checkbox"
              checked={hideEmpty}
              onChange={(event) => setHideEmpty(event.target.checked)}
              className="h-4 w-4 cursor-pointer rounded border-border accent-primary"
            />
            Hide Unconfigured Components
          </label>
          <dl className="flex items-center gap-5 text-right">
            <div>
              <dt className="text-xs text-muted">Selected Items</dt>
              <dd className="text-lg font-bold leading-tight text-foreground">{chosen.length}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Total Amount</dt>
              <dd className="text-lg font-bold leading-tight text-primary">{formatBdt(total)}</dd>
            </div>
          </dl>
        </div>

        <div aria-live="polite">
          {notice && NoticeIcon && (
            <div className={`flex items-start gap-2 border-b px-4 py-3 text-sm sm:px-5 ${noticeStyles[notice.tone].box}`}>
              <NoticeIcon className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2.25} aria-hidden />
              <p className="flex-1">{notice.text}</p>
              <button
                type="button"
                onClick={() => setNotice(null)}
                aria-label="Dismiss message"
                className="-my-1 flex h-7 w-7 shrink-0 items-center justify-center rounded opacity-70 hover:opacity-100"
              >
                <X className="h-4 w-4" aria-hidden />
              </button>
            </div>
          )}
        </div>

        {hideEmpty && chosen.length === 0 && (
          <p className="px-4 py-10 text-center text-sm text-muted sm:px-5">
            No components selected yet. Untick &ldquo;Hide Unconfigured Components&rdquo; to start building.
          </p>
        )}

        {groups.map((group, index) => {
          const rows = group.components.filter((component) => !hideEmpty || build[component.key]);
          if (rows.length === 0) {
            return null;
          }
          return (
            <section key={group.id} aria-labelledby={`group-${group.id}`}>
              <div className="flex items-center justify-between gap-3 bg-navy px-4 py-3 sm:px-5">
                <h2 id={`group-${group.id}`} className="text-base font-semibold text-white">
                  {group.title}
                </h2>
                {index === 0 && (
                  <button
                    type="button"
                    onClick={clearAll}
                    disabled={chosen.length === 0}
                    className="flex h-8 items-center gap-1.5 rounded-md bg-danger px-3 text-xs font-semibold text-white transition-colors hover:bg-danger/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <X className="h-3.5 w-3.5" strokeWidth={3} aria-hidden />
                    Clear All
                  </button>
                )}
              </div>
              <ul className="divide-y divide-border">
                {rows.map((component) => (
                  <BuilderRow
                    key={component.key}
                    component={component}
                    build={build}
                    dependencyLabel={component.dependsOn && !build[component.dependsOn] ? labelOf(component.dependsOn) : undefined}
                  />
                ))}
              </ul>
            </section>
          );
        })}
      </div>

      {printing && <BuildPrintSheet rows={summaryRows} total={total} />}
    </>
  );
}

function BuilderRow({
  component,
  build,
  dependencyLabel,
}: {
  component: BuilderComponent;
  build: BuilderSelection;
  dependencyLabel?: string;
}) {
  const product = build[component.key];
  const issue = product ? compatIssue(component.key, product, build) : null;
  const href = chooseHref(component.key, build);

  return (
    // Target of /pc-builder#slot-{key} when returning from the Choose page.
    <li
      id={`slot-${component.key}`}
      className="flex scroll-mt-28 items-center gap-3 px-4 py-3.5 sm:gap-4 sm:px-5 xl:scroll-mt-40"
    >
      <span className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-md border border-border bg-white sm:h-16 sm:w-16">
        {product ? (
          <ProductImage
            src={product.image}
            alt=""
            width={64}
            height={64}
            sizes="64px"
            className="max-h-full w-auto object-contain p-1"
          />
        ) : (
          <BuilderIcon name={component.icon} className="h-8 w-8 text-muted/70" />
        )}
      </span>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <h3 className="text-[15px] font-semibold text-foreground">{component.label}</h3>
          {component.required && (
            <span className="rounded-sm bg-navy px-1.5 py-px text-[11px] font-medium text-white">Required</span>
          )}
          {dependencyLabel && (
            <span
              className="rounded-sm bg-danger/10 px-1.5 py-px text-[11px] font-medium text-danger"
              title={`Choose a ${dependencyLabel} first to see compatible options`}
            >
              * {dependencyLabel}
            </span>
          )}
        </div>
        {product ? (
          <>
            <Link
              href={productHref(product.slug)}
              className="mt-0.5 line-clamp-2 text-sm leading-snug text-foreground/85 hover:text-primary hover:underline"
            >
              {product.name}
            </Link>
            <p className="mt-0.5 text-sm font-bold text-primary sm:hidden">{formatBdt(product.price)}</p>
            {issue && (
              <p className="mt-1 flex items-start gap-1 text-xs font-medium text-danger">
                <AlertTriangle className="mt-px h-3.5 w-3.5 shrink-0" strokeWidth={2.25} aria-hidden />
                {issue}
              </p>
            )}
          </>
        ) : (
          <p className="mt-0.5 text-sm text-muted">No product selected</p>
        )}
      </div>

      {product ? (
        <div className="flex shrink-0 items-center gap-3">
          <span className="hidden text-base font-bold text-primary sm:block">{formatBdt(product.price)}</span>
          <div className="flex gap-1.5">
            <Link
              href={href}
              data-change={component.key}
              aria-label={`Change ${component.label}`}
              title="Change"
              className="flex h-9 w-9 items-center justify-center rounded-md border border-border text-foreground transition-colors hover:border-primary hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <RefreshCw className="h-4 w-4" strokeWidth={2.25} aria-hidden />
            </Link>
            <button
              type="button"
              onClick={() => {
                buildActions.remove(component.key);
                // Keep keyboard focus on this row once its buttons change.
                requestAnimationFrame(() => {
                  document.querySelector<HTMLElement>(`[data-choose="${component.key}"]`)?.focus();
                });
              }}
              aria-label={`Remove ${component.label}`}
              title="Remove"
              className="flex h-9 w-9 items-center justify-center rounded-md border border-border text-danger transition-colors hover:border-danger hover:bg-danger/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-danger"
            >
              <Trash2 className="h-4 w-4" strokeWidth={2.25} aria-hidden />
            </button>
          </div>
        </div>
      ) : (
        <Link
          href={href}
          data-choose={component.key}
          aria-label={`Choose ${component.label}`}
          className="flex h-10 shrink-0 items-center rounded-md bg-navy px-4 text-sm font-semibold text-white transition-colors hover:bg-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:px-6"
        >
          Choose
        </Link>
      )}
    </li>
  );
}
