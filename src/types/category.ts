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
  /**
   * Top SEO text: rich text (HTML) under the category title, shown collapsed with
   * "Read more". May contain placeholders ({name}, {year}, {count}, … see
   * src/lib/category-seo.ts). Absent = a line generated from the price range.
   */
  description?: string;
  /**
   * Bottom SEO text: rich text (HTML) shown below the product grid. May contain
   * placeholders like description.
   */
  seoContent?: string;
  /** Search result title / description (plain text, placeholders allowed). Absent = defaults. */
  metaTitle?: string;
  metaDescription?: string;
};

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
  | "watch"
  | "pc-case"
  | "fan"
  | "gamepad"
  | "chair"
  | "smartphone"
  | "tablet"
  | "camera"
  | "webcam"
  | "tv"
  | "speaker"
  | "mic"
  | "projector"
  | "server"
  | "network"
  | "cctv"
  | "cable"
  | "usb"
  | "power"
  | "software"
  | "phone-tablet"
  | "appliance";

export type FeaturedCategory = {
  slug: string;
  /** Same as Category.path. */
  path: string;
  name: string;
  icon: CategoryIconName;
};
