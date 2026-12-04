import type { CategoryMenu } from "@/types/category-menu";

const phoneAndTab: CategoryMenu = {
  items: [
    { id: "mobile-phone", label: "Mobile Phone", href: "#" },
    {
      id: "tablet-pc",
      label: "Tablet PC",
      href: "#",
      flyout: [
        { label: "Teclast", href: "#" },
        { label: "Apple Tablet", href: "#" },
        { label: "Amazon", href: "#" },
        { label: "Realme", href: "#" },
        { label: "Infinix", href: "#" },
        { label: "Honor", href: "#" },
        { label: "SAMSUNG", href: "#" },
        { label: "Lenovo", href: "#" },
        { label: "Huawei", href: "#" },
        { label: "Walton", href: "#" },
        { label: "Xiaomi", href: "#" },
        { label: "ZTE", href: "#" },
        { label: "OnePlus", href: "#" },
        { label: "Chuwi", href: "#" },
        { label: "Tecno", href: "#" },
      ],
    },
    {
      id: "graphics-tablet",
      label: "Graphics Tablet",
      href: "#",
      flyout: [
        { label: "XP-Pen", href: "#" },
        { label: "VEIKK", href: "#" },
        { label: "Wacom", href: "#" },
        { label: "Huion", href: "#" },
        { label: "Graphics Tablet Accessories", href: "#" },
      ],
    },
    { id: "adapter-charger", label: "Adapter & Charger", href: "#" },
    {
      id: "mobile-accessories",
      label: "Mobile Phone Accessories",
      href: "#",
    },
  ],
};

const simple = (labels: string[]): CategoryMenu => ({
  items: labels.map((label) => ({
    id: label.toLowerCase().replace(/\s+/g, "-"),
    label,
    href: "#",
  })),
});

export const categoryMenus: Record<string, CategoryMenu> = {
  Laptop: simple([
    "All Laptops",
    "Gaming Laptop",
    "Business Laptop",
    "Student Laptop",
    "MacBook",
    "Laptop Accessories",
  ]),
  Desktop: simple(["Brand PC", "All-in-One", "Mini PC", "Gaming Desktop"]),
  Components: simple([
    "Processor",
    "Motherboard",
    "Graphics Card",
    "RAM",
    "SSD",
    "Power Supply",
  ]),
  "Phone & Tab": phoneAndTab,
  Monitor: simple(["Gaming Monitor", "IPS Monitor", "Curved Monitor", "4K Monitor"]),
  Gaming: simple(["Gaming Console", "Gaming Chair", "Controller", "Gaming Mouse"]),
};