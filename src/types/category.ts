import type { ContentSection } from "@/types/product";

/** One node of the category tree (top-level → sub-category → brand/series). */
export type Category = {
  id: string;
  /** Unique across all categories (Laravel `categories.slug`). */
  slug: string;
  /**
   * Slugs from the root to this node, e.g. "components/ssd". The storefront
   * URL is `/${path}`; Laravel can return it with the tree or it is derived.
   */
  path: string;
  name: string;
  children?: Category[];
  /** Intro paragraph under the category title. */
  description?: string;
  /** Long-form SEO content shown below the product grid. */
  seoContent?: CategorySeoSection[];
};

/** Structured CMS content; map Laravel's rich text onto these blocks. */
export type CategorySeoSection = ContentSection;

export type CategoryIconName =
  | "laptop"
  | "desktop"
  | "cpu"
  | "circuit-board"
  | "gpu"
  | "memory-stick"
  | "hard-drive"
  | "monitor"
  | "box"
  | "keyboard"
  | "mouse"
  | "headphones"
  | "router"
  | "printer"
  | "battery-charging"
  | "watch";

export type FeaturedCategory = {
  slug: string;
  /** Same as Category.path. */
  path: string;
  name: string;
  icon: CategoryIconName;
};
