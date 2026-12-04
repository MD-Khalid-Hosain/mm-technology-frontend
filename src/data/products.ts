import type { Product } from "@/types/product";

const baseProducts: Omit<Product, "id">[] = [
  {
    name: "ASUS Vivobook 15 X1504VA-NJ352W Core i5 13th Gen 15.6″ FHD Laptop",
    price: 71990,
    originalPrice: 78990,
    saveAmount: 7000,
    image: "/images/placeholder-laptop.svg",
    slug: "asus-vivobook-15",
  },
  {
    name: "TP-Link Archer AX73 AX5400 Dual-Band Gigabit Wi-Fi 6 Router",
    price: 8990,
    originalPrice: 11500,
    saveAmount: 2510,
    image: "/images/placeholder-router.svg",
    slug: "tp-link-archer-ax73",
  },
  {
    name: "Gigabyte B760M DS3H DDR5 Intel 12th/13th/14th Gen Micro ATX Motherboard",
    price: 15400,
    originalPrice: 16500,
    saveAmount: 1100,
    image: "/images/placeholder-motherboard.svg",
    slug: "gigabyte-b760m",
  },
  {
    name: "Corsair Vengeance LPX 16GB DDR4 3200MHz Desktop RAM",
    price: 4990,
    originalPrice: 5600,
    saveAmount: 610,
    image: "/images/placeholder-ram.svg",
    slug: "corsair-vengeance-16gb",
  },
  {
    name: "Western Digital Blue SN580 1TB NVMe M.2 Internal SSD",
    price: 8700,
    originalPrice: 9500,
    saveAmount: 800,
    image: "/images/placeholder-ssd.svg",
    slug: "wd-blue-sn580",
  },
  {
    name: "MSI MAG A650BN 650W 80 Plus Bronze Power Supply",
    price: 6200,
    originalPrice: 7000,
    saveAmount: 800,
    image: "/images/placeholder-psu.svg",
    slug: "msi-mag-a650bn",
  },
];

function withIds(prefix: string): Product[] {
  return baseProducts.map((p, i) => ({
    ...p,
    id: `${prefix}-${i + 1}`,
  }));
}

export const flashSaleProducts = withIds("flash");
export const featuredProducts = withIds("featured");
export const latestProducts = withIds("latest");
export const bestSellingProducts = withIds("bestseller");