export type Product = {
  id: string;
  name: string;
  price: number;
  originalPrice: number;
  saveAmount: number;
  image: string;
  slug: string;
};

export type Category = {
  id: string;
  name: string;
  icon: string;
};

export type ProductSectionConfig = {
  id: string;
  title: string;
  variant: "flash" | "standard";
};