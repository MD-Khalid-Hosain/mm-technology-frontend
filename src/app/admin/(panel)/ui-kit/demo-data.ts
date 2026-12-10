import { categoryTree } from "@/data/categories";
import { products } from "@/data/products";
import type { Category } from "@/types/category";
import type { StockStatus } from "@/types/product";

/*
 * UI Kit only: filters the mock catalogue the way the Laravel admin product
 * endpoint will (A1), so the table demo exercises search, filters, sort and paging.
 */

export type DemoProductRow = {
  id: string;
  name: string;
  sku: string;
  brand: string;
  category: string;
  price: number;
  originalPrice: number;
  stockStatus: StockStatus;
  image: string;
};

function flatten(nodes: Category[], into = new Map<string, string>()) {
  for (const node of nodes) {
    into.set(node.slug, node.name);
    if (node.children) {
      flatten(node.children, into);
    }
  }
  return into;
}

const categoryNames = flatten(categoryTree);

const rows: DemoProductRow[] = products.map((product) => ({
  id: product.id,
  name: product.name,
  sku: product.sku ?? product.code ?? product.id.toUpperCase(),
  brand: product.brand,
  category: categoryNames.get(product.categorySlug) ?? product.categorySlug,
  price: product.price,
  originalPrice: product.originalPrice,
  stockStatus: product.stockStatus,
  image: product.image,
}));

export const demoBrands = [...new Set(rows.map((row) => row.brand))].sort().map((brand) => ({ value: brand, label: brand }));

type Query = Record<string, string | string[] | undefined>;
const one = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? "";

const PER_PAGE_OPTIONS = [10, 20, 50, 100];

export function queryDemoProducts(query: Query) {
  const q = one(query.q).trim().toLowerCase();
  const brand = one(query.brand);
  const stock = one(query.stock);
  const sort = one(query.sort);
  const perPageRaw = Number(one(query.per_page));
  const perPage = PER_PAGE_OPTIONS.includes(perPageRaw) ? perPageRaw : 10;

  let list = rows.filter(
    (row) =>
      (!q || row.name.toLowerCase().includes(q) || row.sku.toLowerCase().includes(q)) &&
      (!brand || row.brand === brand) &&
      (!stock || row.stockStatus === stock),
  );

  const key = sort.replace(/^-/, "") as "name" | "price";
  if (key === "name" || key === "price") {
    const direction = sort.startsWith("-") ? -1 : 1;
    list = [...list].sort((a, b) =>
      key === "price" ? (a.price - b.price) * direction : a.name.localeCompare(b.name) * direction,
    );
  }

  const total = list.length;
  const pages = Math.max(1, Math.ceil(total / perPage));
  const page = Math.min(Math.max(1, Number(one(query.page)) || 1), pages);

  return { rows: list.slice((page - 1) * perPage, page * perPage), total, page, perPage, perPageOptions: PER_PAGE_OPTIONS };
}
