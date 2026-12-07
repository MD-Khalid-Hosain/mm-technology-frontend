import type { BuilderComponentKey, BuilderCompat, BuilderProduct, BuilderSelection } from "@/types/pc-builder";
import type { Product } from "@/types/product";

/** Slots that a choice in `key` must be compatible with. */
export const COMPAT_PEERS: Partial<Record<BuilderComponentKey, BuilderComponentKey[]>> = {
  processor: ["motherboard"],
  motherboard: ["processor", "ram"],
  ram: ["processor", "motherboard"],
};

/** URL param carrying a peer's product id, e.g. `with_processor=cpu3`. */
export const peerParam = (key: BuilderComponentKey) => `with_${key}`;

/** Ids of the chosen peers of `key`, for the compatibility filter. */
export function peerIdsOf(key: BuilderComponentKey, build: BuilderSelection): Record<string, string> {
  const params: Record<string, string> = {};
  for (const peer of COMPAT_PEERS[key] ?? []) {
    const id = build[peer]?.id;
    if (id) {
      params[peerParam(peer)] = id;
    }
  }
  return params;
}

/** The "Choose / Change component" page for one slot, filtered by the chosen peers. */
export function chooseHref(key: BuilderComponentKey, build: BuilderSelection): string {
  const search = new URLSearchParams(peerIdsOf(key, build)).toString();
  return `/pc-builder/choose/${key}${search ? `?${search}` : ""}`;
}

/** Reads compatibility facts from product attributes (Laravel: product specs). */
export function compatOf(product: Pick<Product, "attributes">): BuilderCompat | undefined {
  const { socket, memory_type: memoryType, memory_support: memorySupport } = product.attributes ?? {};
  if (!socket && !memoryType && !memorySupport) {
    return undefined;
  }
  return {
    socket,
    memoryType,
    memorySupport: memorySupport?.split("/").map((value) => value.trim()),
  };
}

/** Product snapshot stored in the build (localStorage). */
export function toBuilderProduct(product: Product): BuilderProduct {
  return {
    id: product.id,
    slug: product.slug,
    name: product.name,
    image: product.image,
    price: product.price,
    originalPrice: product.originalPrice,
    stockStatus: product.stockStatus,
    brand: product.brand,
    highlights: product.highlights?.slice(0, 3),
    compat: compatOf(product),
  };
}

/**
 * Why `product` does not fit the rest of `build` in slot `key`, or null when
 * it fits (or there is not enough information to tell).
 */
export function compatIssue(
  key: BuilderComponentKey,
  product: Pick<BuilderProduct, "compat">,
  build: BuilderSelection,
): string | null {
  const own = product.compat;
  const cpu = build.processor?.compat;
  const board = build.motherboard?.compat;

  if (key === "processor" && own?.socket && board?.socket && own.socket !== board.socket) {
    return `Socket ${own.socket} does not fit the selected motherboard (${board.socket}).`;
  }
  if (key === "motherboard" && own?.socket && cpu?.socket && own.socket !== cpu.socket) {
    return `Socket ${own.socket} does not fit the selected processor (${cpu.socket}).`;
  }
  if (key === "ram" && own?.memoryType) {
    if (board?.memoryType && own.memoryType !== board.memoryType) {
      return `${own.memoryType} memory does not fit the selected motherboard (${board.memoryType}).`;
    }
    if (cpu?.memorySupport && !cpu.memorySupport.includes(own.memoryType)) {
      return `The selected processor supports ${cpu.memorySupport.join(" / ")} only.`;
    }
  }
  if (key === "motherboard" && own?.memoryType && build.ram?.compat?.memoryType) {
    if (own.memoryType !== build.ram.compat.memoryType) {
      return `This ${own.memoryType} motherboard does not fit the selected ${build.ram.compat.memoryType} RAM.`;
    }
  }
  return null;
}
