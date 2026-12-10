export type StockStatus = "in_stock" | "out_of_stock" | "pre_order" | "upcoming";

/** Shape the Laravel product resource is expected to map onto. */
export type Product = {
  id: string;
  slug: string;
  name: string;
  brand: string;
  /** Slug of the most specific category the product belongs to. */
  categorySlug: string;
  /** Selling price in BDT. */
  price: number;
  /** Regular price in BDT; when higher than `price` the product is on discount. */
  originalPrice: number;
  image: string;
  stockStatus: StockStatus;
  /** Short key-spec lines shown on listing cards and the product page. */
  highlights?: string[];
  /** Filterable attributes: facet key → display value (e.g. processor: "Intel Core i7"). */
  attributes?: Record<string, string>;
  /** Optional promo strip text on listing cards (e.g. branch availability). */
  promoLabel?: string;

  /* ---- Product page details (optional; sections hide when absent) ---- */
  /** Extra gallery images after `image`. */
  gallery?: string[];
  /** Store product code shown as "Product ID". */
  code?: string;
  sku?: string;
  model?: string;
  /** Human-readable warranty, e.g. "3 Years". */
  warranty?: string;
  rating?: ProductRating;
  specifications?: SpecGroup[];
  /** Rich text (HTML from the admin editor: p, h3, h4, strong, em, u, s, lists, blockquote, links). */
  description?: string;
  faqs?: ProductFaq[];
  /**
   * Rich text for the "Price in Bangladesh" block under the details. May contain
   * placeholders ({price}, {year}, … see src/lib/product-seo.ts). Absent = default text.
   */
  seoContent?: string;
  /** Search result title (plain text, placeholders allowed). Absent = product name. */
  metaTitle?: string;
  /** Search result description (plain text, placeholders allowed). Absent = generated. */
  metaDescription?: string;
};

export type ProductRating = {
  /** 0–5. */
  average: number;
  count: number;
};

/** One titled block of the specification table, e.g. "Display". */
export type SpecGroup = {
  title: string;
  /** `value` may contain "
" for multi-line values. */
  rows: { label: string; value: string }[];
};

export type ProductFaq = {
  question: string;
  answer: string;
};

/** Heading + paragraphs; shared by product descriptions and category SEO text. */
export type ContentSection = {
  heading: string;
  paragraphs: string[];
};

export type ProductSection = "flash" | "featured" | "latest" | "best-selling";

export type FlashSale = {
  /** ISO 8601 date-time when the sale ends. */
  endsAt: string;
  products: Product[];
};

/** Compact product row for the live search dropdown. */
export type ProductSuggestion = Pick<
  Product,
  "id" | "slug" | "name" | "image" | "price" | "originalPrice" | "stockStatus"
>;

/** Live search response: the first few matches plus the total match count. */
export type SearchSuggestions = {
  query: string;
  total: number;
  items: ProductSuggestion[];
};
