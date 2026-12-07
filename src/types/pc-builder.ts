import type { ProductListing } from "@/types/listing";
import type { ProductSuggestion } from "@/types/product";

export type BuilderComponentKey =
  | "processor"
  | "motherboard"
  | "ram"
  | "storage"
  | "graphics-card"
  | "power-supply"
  | "cpu-cooler"
  | "casing"
  | "monitor"
  | "case-fan"
  | "ups"
  | "software"
  | "mouse"
  | "keyboard"
  | "headphone";

export type BuilderIconName =
  | "cpu"
  | "circuit-board"
  | "memory-stick"
  | "hard-drive"
  | "gpu"
  | "plug"
  | "cooler"
  | "pc-case"
  | "monitor"
  | "fan"
  | "battery"
  | "software"
  | "mouse"
  | "keyboard"
  | "headphones";

/** One slot of the builder, e.g. "Processor". */
export type BuilderComponent = {
  key: BuilderComponentKey;
  label: string;
  icon: BuilderIconName;
  required?: boolean;
  /** Slot whose choice filters this one for compatibility (shown as "* Processor"). */
  dependsOn?: BuilderComponentKey;
  /** Categories (and their sub-categories) the picker lists products from. */
  categorySlugs: string[];
};

export type BuilderGroup = {
  id: string;
  title: string;
  components: BuilderComponent[];
};

/** Compatibility facts read from product attributes. */
export type BuilderCompat = {
  /** CPU / motherboard socket, e.g. "LGA1700", "AM5". */
  socket?: string;
  /** RAM / motherboard memory type, e.g. "DDR5". */
  memoryType?: string;
  /** Memory types a processor supports. */
  memorySupport?: string[];
};

/** Product snapshot stored in a build: enough to render, export and add to cart. */
export type BuilderProduct = ProductSuggestion & {
  brand: string;
  highlights?: string[];
  compat?: BuilderCompat;
};

export type BuilderSelection = Partial<Record<BuilderComponentKey, BuilderProduct>>;

/** "Choose component" page data: a product listing plus the compatibility filter applied. */
export type BuilderListing = ProductListing & {
  /** Human-readable compatibility filter applied, if any. */
  compatibleWith?: string;
};
