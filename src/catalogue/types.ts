export type Product = {
  id: string;
  name: string;
  category: string;
  description: string;
  icon: string;
  plan: string;
  priceCents: number;
  seats: number;
  features: { export: boolean; sso: boolean; api: boolean };
};
export type CatalogueQuery = {
  q: string;
  category: string;
  sort: string;
  page: number;
  pageSize: number;
  maxPrice: number;
};
export type CatalogueResponse = {
  items: Product[];
  total: number;
  page: number;
  pageSize: number;
  pages: number;
  categories: string[];
};
