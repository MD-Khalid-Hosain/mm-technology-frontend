import { categoryTree, featuredCategories } from "@/data/categories";
import { categoryContent } from "@/data/categoryContent";
import { products as seedProducts } from "@/data/products";
import { slugifyName } from "@/lib/api/admin-client";
import type { Category, CategoryIconName, FeaturedCategory } from "@/types/category";

/*
 * Development-only store for admin categories and brands, shared by the
 * admin products and admin catalog mocks. Lives on globalThis so it survives
 * hot reloads; edits are lost when the dev server restarts. The storefront
 * mock keeps reading src/data, so admin edits do not show in the store until
 * Laravel is connected.
 */

export type DevCategory = {
  id: string;
  parentId: string | null;
  slug: string;
  name: string;
  description: string;
  seoContent: string;
  metaTitle: string;
  metaDescription: string;
  isActive: boolean;
  isFeatured: boolean;
  icon: CategoryIconName | null;
  /** Position among featured tiles (lower first). */
  featuredOrder: number;
  /** Position among siblings (lower first). */
  sortOrder: number;
  updatedAt: string;
};

export type DevBrand = { id: string; name: string; slug: string; updatedAt: string };

type DevCatalog = {
  version: number;
  categories: Map<string, DevCategory>;
  brands: Map<string, DevBrand>;
  nextId: number;
};

/** Bump when the shapes above change so a store kept across hot reloads is rebuilt. */
const DEV_CATALOG_VERSION = 4;
const globalStore = globalThis as typeof globalThis & { __mmAdminCatalog?: DevCatalog };

/** Extra brands so the Brands list has a realistic size in development. */
const EXTRA_BRANDS = [
  "Acer", "Apple", "Dell", "HP", "Lenovo", "MSI", "Intel", "AMD", "Samsung", "Kingston", "Corsair", "Western Digital",
  "Seagate", "Logitech", "A4Tech", "Fantech", "Havit", "Redragon", "Rapoo", "Edifier", "JBL", "Xiaomi", "Baseus",
  "Anker", "Ugreen", "Orico", "Transcend", "SanDisk", "Apacer", "Walton", "Huawei", "Wacom", "Huion", "XP-Pen",
  "Thermaltake", "Cooler Master", "DeepCool", "Antec", "Lian Li", "ViewSonic", "BenQ", "LG", "Canon", "Epson",
];

function seed(): DevCatalog {
  const base = Date.parse("2026-10-20T10:00:00+06:00");
  const stamp = (i: number) => new Date(base + i * 3 * 3600_000).toISOString();

  const categories = new Map<string, DevCategory>();
  const featured = new Map(featuredCategories.map((f, i) => [f.slug, { icon: f.icon, order: i }]));
  let i = 0;
  const walk = (nodes: Category[], parentId: string | null) => {
    nodes.forEach((node, index) => {
      const content = categoryContent[node.slug] ?? {};
      const tile = featured.get(node.slug);
      categories.set(node.id, {
        id: node.id,
        parentId,
        slug: node.slug,
        name: node.name,
        description: content.description ?? "",
        seoContent: content.seoContent ?? "",
        metaTitle: content.metaTitle ?? "",
        metaDescription: content.metaDescription ?? "",
        isActive: true,
        isFeatured: Boolean(tile),
        icon: tile?.icon ?? null,
        featuredOrder: tile?.order ?? 0,
        sortOrder: index,
        updatedAt: stamp(i++),
      });
      walk(node.children ?? [], node.id);
    });
  };
  walk(categoryTree, null);

  const brands = new Map<string, DevBrand>();
  [...seedProducts.map((p) => p.brand), ...EXTRA_BRANDS].forEach((name, index) => {
    const slug = slugifyName(name);
    if (!brands.has(slug)) brands.set(slug, { id: slug, name, slug, updatedAt: stamp(index) });
  });

  return { version: DEV_CATALOG_VERSION, categories, brands, nextId: 1 };
}

export function devCatalog(): DevCatalog {
  if (globalStore.__mmAdminCatalog?.version !== DEV_CATALOG_VERSION) {
    globalStore.__mmAdminCatalog = seed();
  }
  return globalStore.__mmAdminCatalog;
}

export function devNextId(prefix: string): string {
  return `${prefix}-${devCatalog().nextId++}`;
}

/** Children of `parentId` in display order. */
export function devChildren(parentId: string | null): DevCategory[] {
  return [...devCatalog().categories.values()]
    .filter((c) => c.parentId === parentId)
    .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));
}

/** Root → category (inclusive), or [] when the id is unknown. */
export function devCategoryTrail(id: string): DevCategory[] {
  const { categories } = devCatalog();
  const trail: DevCategory[] = [];
  let current = categories.get(id);
  while (current && trail.length < 10) {
    trail.unshift(current);
    current = current.parentId ? categories.get(current.parentId) : undefined;
  }
  return trail;
}

export const devCategoryPath = (id: string) =>
  devCategoryTrail(id)
    .map((c) => c.slug)
    .join("/");

/** Ids of the category and all its descendants. */
export function devDescendantIds(id: string): Set<string> {
  const out = new Set([id]);
  for (const child of devChildren(id)) {
    for (const nested of devDescendantIds(child.id)) out.add(nested);
  }
  return out;
}

/** Plain tree (id, slug, path, name, children) as the storefront Category type, hidden ones included. */
export function devCategoryTree(parentId: string | null = null, parentPath = ""): Category[] {
  return devChildren(parentId).map((c) => {
    const path = parentPath ? `${parentPath}/${c.slug}` : c.slug;
    const children = devCategoryTree(c.id, path);
    return children.length ? { id: c.id, slug: c.slug, path, name: c.name, children } : { id: c.id, slug: c.slug, path, name: c.name };
  });
}

/**
 * Home page tiles as the admin arranged them (Categories › Home page tiles): featured, shown,
 * with every parent shown, in tile order. Used by the store's development mock.
 */
export function devFeaturedTiles(): FeaturedCategory[] {
  return [...devCatalog().categories.values()]
    .filter((c): c is DevCategory & { icon: CategoryIconName } => c.isFeatured && c.icon !== null)
    .filter((c) => devCategoryTrail(c.id).every((node) => node.isActive))
    .sort((a, b) => a.featuredOrder - b.featuredOrder)
    .map((c) => ({ slug: c.slug, path: devCategoryPath(c.id), name: c.name, icon: c.icon }));
}

/**
 * Category menu as the admin arranged it (order, names, hidden ones left out), for the
 * store's development mock. Categories whose page is not in the store's sample tree (`known`
 * paths) are left out so every menu link works.
 */
export function devStoreMenuTree(known: Set<string>, parentId: string | null = null, parentPath = ""): Category[] {
  return devChildren(parentId).flatMap((c) => {
    const path = parentPath ? `${parentPath}/${c.slug}` : c.slug;
    if (!c.isActive || !known.has(path)) return [];
    const children = devStoreMenuTree(known, c.id, path);
    const node: Category = { id: c.id, slug: c.slug, path, name: c.name };
    if (children.length) node.children = children;
    return [node];
  });
}

export function devBrandList(): DevBrand[] {
  return [...devCatalog().brands.values()].sort((a, b) => a.name.localeCompare(b.name));
}
