import { categories, parseCatalogueQuery } from './catalogue.mjs';

// Small sample data for the local product comparison exercise.
const families = [
  [
    'Flowboard',
    'Productivity',
    'Plan projects with a shared view of priorities and ownership.',
    'board',
  ],
  ['Tasknest', 'Productivity', 'Keep team handoffs and recurring work in one place.', 'check'],
  [
    'Inkspace',
    'Design',
    'Organize design reviews, assets, and reusable interface patterns.',
    'edit',
  ],
  ['Framekit', 'Design', 'Bring prototypes and component documentation together.', 'board'],
  [
    'Buildlane',
    'Development',
    'Track release work and keep deployment checklists visible.',
    'code',
  ],
  ['Patchbook', 'Development', 'Document technical decisions alongside your team’s work.', 'git'],
  [
    'Metricdesk',
    'Analytics',
    'Explore operational metrics with readable, exportable reports.',
    'receipt',
  ],
  [
    'Signalroom',
    'Analytics',
    'Share recurring reports and investigate changes over time.',
    'search',
  ],
];
const tiers = [
  { name: 'Starter', seats: 3, extra: 0, export: true, sso: false, api: false },
  { name: 'Team', seats: 15, extra: 24, export: true, sso: false, api: true },
  { name: 'Scale', seats: 50, extra: 79, export: true, sso: true, api: true },
];

export const products = families.flatMap(([family, category, description, icon], familyIndex) =>
  tiers.map((tier, tierIndex) => ({
    id: `tool-${String(familyIndex * 3 + tierIndex + 1).padStart(2, '0')}`,
    name: `${family} ${tier.name}`,
    category,
    description,
    icon,
    plan: tier.name,
    priceCents: (9 + familyIndex * 3 + tier.extra) * 100,
    seats: tier.seats,
    features: { export: tier.export, sso: tier.sso, api: tier.api },
  })),
);

export function queryCatalogue(search) {
  const query = parseCatalogueQuery(search);
  const filtered = products.filter(
    (product) =>
      `${product.name} ${product.description} ${product.category}`
        .toLowerCase()
        .includes(query.q.toLowerCase()) &&
      (query.category === 'All' || product.category === query.category) &&
      product.priceCents <= query.maxPrice * 100,
  );
  filtered.sort((a, b) =>
    query.sort === 'price-asc'
      ? a.priceCents - b.priceCents || a.name.localeCompare(b.name)
      : query.sort === 'price-desc'
        ? b.priceCents - a.priceCents || a.name.localeCompare(b.name)
        : a.name.localeCompare(b.name),
  );
  const pages = Math.max(1, Math.ceil(filtered.length / query.pageSize));
  const page = Math.min(query.page, pages);
  return {
    items: filtered.slice((page - 1) * query.pageSize, page * query.pageSize),
    total: filtered.length,
    page,
    pageSize: query.pageSize,
    pages,
    categories,
  };
}
