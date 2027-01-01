export const categories = ['Productivity', 'Design', 'Development', 'Analytics'];
export const catalogueSorts = ['name', 'price-asc', 'price-desc'];

export function parseCatalogueQuery(search) {
  const params = search instanceof URLSearchParams ? search : new URLSearchParams(search);
  const integer = (key, fallback, min, max) => {
    const value = Number(params.get(key));
    return params.has(key) && Number.isInteger(value) && value >= min && value <= max
      ? value
      : fallback;
  };
  return {
    q: (params.get('q') || '').trim().slice(0, 80),
    category: categories.includes(params.get('category')) ? params.get('category') : 'All',
    sort: catalogueSorts.includes(params.get('sort')) ? params.get('sort') : 'name',
    page: integer('page', 1, 1, 1000),
    pageSize: [6, 12].includes(Number(params.get('pageSize'))) ? Number(params.get('pageSize')) : 6,
    maxPrice: integer('maxPrice', 200, 0, 200),
  };
}

export function catalogueSearch(query) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) params.set(key, String(value));
  return params;
}
