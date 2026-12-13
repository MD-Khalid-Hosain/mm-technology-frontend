"use client";

import { Textarea, TextInput } from "./fields";
import { cx } from "./cx";
import { MAX_META_DESCRIPTION, MAX_META_TITLE } from "@/lib/admin-product-fields";
import { clip, META_DESCRIPTION_IDEAL, META_TITLE_IDEAL, TITLE_SUFFIX } from "@/lib/product-seo";

type Props = {
  title: string;
  description: string;
  onTitleChange: (value: string) => void;
  onDescriptionChange: (value: string) => void;
  /** Fills the placeholders with the current form values. */
  fill: (text: string) => string;
  /** Used when the meta title / description is empty (already filled in). */
  defaultTitle: string;
  defaultDescription: string;
  /** Store path shown in the preview, without the leading slash. */
  path: string;
  /** What an empty title falls back to, e.g. "the product name". */
  defaultTitleLabel: string;
  descriptionPlaceholder: string;
  errors: Record<string, string>;
};

/** Typed length against what Google usually shows; amber when it will be cut. */
function Counter({ length, ideal }: { length: number; ideal: number }) {
  return (
    <span className={cx("ml-auto tabular-nums", length > ideal ? "font-medium text-[#8a6400]" : "text-muted")}>
      {length} / {ideal}
    </span>
  );
}

/** Meta title + description with a live search-result preview (products and categories). */
export function SeoListingEditor({
  title,
  description,
  onTitleChange,
  onDescriptionChange,
  fill,
  defaultTitle,
  defaultDescription,
  path,
  defaultTitleLabel,
  descriptionPlaceholder,
  errors,
}: Props) {
  const filledTitle = fill(title) || defaultTitle;
  const filledDescription = fill(description) || defaultDescription;
  const shownTitle = filledTitle ? `${filledTitle}${TITLE_SUFFIX}` : "";

  return (
    <div className="grid gap-4">
      <TextInput
        id="meta_title"
        name="meta_title"
        label="Meta title"
        value={title}
        onChange={(event) => onTitleChange(event.target.value)}
        maxLength={MAX_META_TITLE}
        placeholder={defaultTitle || `Empty: ${defaultTitleLabel}`}
        error={errors.meta_title}
        hint={
          <span className="flex flex-wrap justify-between gap-x-3">
            <span>
              Empty uses {defaultTitleLabel}. The store adds “{TITLE_SUFFIX.replace(/^\s*\|\s*/, "")}” at the end.
            </span>
            <Counter length={title.trim() ? filledTitle.length : 0} ideal={META_TITLE_IDEAL} />
          </span>
        }
      />
      <Textarea
        id="meta_description"
        name="meta_description"
        label="Meta description"
        rows={3}
        value={description}
        onChange={(event) => onDescriptionChange(event.target.value.replace(/\n/g, " "))}
        maxLength={MAX_META_DESCRIPTION}
        placeholder={descriptionPlaceholder}
        error={errors.meta_description}
        hint={
          <span className="flex flex-wrap justify-between gap-x-3">
            <span>Placeholders such as {"{year}"} work here too.</span>
            <Counter length={description.trim() ? filledDescription.length : 0} ideal={META_DESCRIPTION_IDEAL} />
          </span>
        }
      />

      <div>
        <p className="mb-2 text-sm font-semibold text-foreground">Search result preview</p>
        <div className="rounded-lg border border-border bg-white p-4" aria-label="Search result preview">
          <p className="flex items-center gap-2 text-xs text-[#4d5156]">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-background text-[10px] font-bold text-primary" aria-hidden>
              MM
            </span>
            <span className="min-w-0">
              <span className="block text-sm text-[#202124]">MM Technology</span>
              <span className="block truncate">mmtechnology.com.bd › {path ? path.split("/").join(" › ") : "page-url"}</span>
            </span>
          </p>
          <p className="mt-2 text-lg leading-snug text-[#1a0dab] [overflow-wrap:anywhere]">
            {shownTitle ? clip(shownTitle, META_TITLE_IDEAL) : <span className="text-muted">Page title{TITLE_SUFFIX}</span>}
          </p>
          <p className="mt-1 text-sm leading-relaxed text-[#4d5156] [overflow-wrap:anywhere]">
            {filledDescription ? clip(filledDescription, META_DESCRIPTION_IDEAL) : <span className="text-muted">Add a name to see the description.</span>}
          </p>
        </div>
        <p className="mt-2 text-xs text-muted">Google may cut long text or choose its own; this shows the usual length.</p>
      </div>
    </div>
  );
}
