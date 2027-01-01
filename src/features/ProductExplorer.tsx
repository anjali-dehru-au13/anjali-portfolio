import { useEffect, useState } from 'react';
import { categories, catalogueSearch, parseCatalogueQuery } from '../../shared/catalogue.mjs';
import { isProduct } from '../catalogue/validation';
import { queryCatalogue } from '../../shared/catalogueData.mjs';
import type { CatalogueQuery, Product } from '../catalogue/types';
import { Badge, Empty, Icon, Modal, Search } from '../components/ui';
import { downloadCsv } from '../lib/download';

const price = (cents: number) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(cents / 100);
const comparisonKey = 'anjali-product-comparison-v1';
const defaultQuery = () => parseCatalogueQuery('') as CatalogueQuery;

export function ProductExplorer() {
  const [query, setQuery] = useState<CatalogueQuery>(
    () => parseCatalogueQuery(location.search) as CatalogueQuery,
  );
  const [search, setSearch] = useState(query.q);
  const [selected, setSelected] = useState<Product[]>(() => {
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(comparisonKey) || '[]');
      return Array.isArray(saved) &&
        saved.length <= 3 &&
        saved.every(isProduct) &&
        new Set(saved.map((p) => p.id)).size === saved.length
        ? saved
        : [];
    } catch {
      return [];
    }
  });
  const [selectionMessage, setSelectionMessage] = useState('');
  const [storageIssue, setStorageIssue] = useState(false);
  const [comparing, setComparing] = useState(false);
  const [details, setDetails] = useState<Product | null>(null);
  const result = queryCatalogue(catalogueSearch(query));

  useEffect(() => {
    if (search.trim().slice(0, 80) === query.q) return;
    const timer = setTimeout(
      () => setQuery((previous) => ({ ...previous, q: search.trim().slice(0, 80), page: 1 })),
      300,
    );
    return () => clearTimeout(timer);
  }, [search, query.q]);
  useEffect(() => {
    const url = new URL(location.href);
    const params = catalogueSearch(query);
    for (const [key, value] of params) url.searchParams.set(key, value);
    history.replaceState(null, '', url);
  }, [query]);
  useEffect(() => {
    try {
      localStorage.setItem(comparisonKey, JSON.stringify(selected));
      setStorageIssue(false);
    } catch {
      setStorageIssue(true);
    }
  }, [selected]);

  const update = (patch: Partial<CatalogueQuery>) =>
    setQuery((previous) => ({ ...previous, ...patch, page: 1 }));
  function toggle(product: Product) {
    const exists = selected.some((item) => item.id === product.id);
    if (!exists && selected.length === 3) {
      setSelectionMessage('Compare up to three plans. Remove one before adding another.');
      return;
    }
    setSelected((previous) =>
      exists ? previous.filter((item) => item.id !== product.id) : [...previous, product],
    );
    setSelectionMessage(
      exists ? `${product.name} removed from comparison.` : `${product.name} added to comparison.`,
    );
  }

  return (
    <>
      <div className="module-heading">
        <div>
          <h3>Product explorer</h3>
          <p>Find and compare tools for a small product team.</p>
        </div>
      </div>
      <p className="catalogue-intro">
        A fictional software catalogue. Prices are illustrative USD monthly plans; nothing is
        purchased.
      </p>
      <div className="catalogue-toolbar">
        <Search value={search} onChange={setSearch} placeholder="Search tools" />
        <label>
          Category
          <select
            aria-label="Product category"
            value={query.category}
            onChange={(event) => update({ category: event.target.value })}
          >
            <option value="All">All categories</option>
            {categories.map((category) => (
              <option key={category}>{category}</option>
            ))}
          </select>
        </label>
        <label>
          Sort by
          <select
            aria-label="Sort products"
            value={query.sort}
            onChange={(event) => update({ sort: event.target.value })}
          >
            <option value="name">Name A–Z</option>
            <option value="price-asc">Price: low to high</option>
            <option value="price-desc">Price: high to low</option>
          </select>
        </label>
        <label>
          Monthly budget
          <select
            aria-label="Maximum monthly price"
            value={query.maxPrice}
            onChange={(event) => update({ maxPrice: Number(event.target.value) })}
          >
            {[0, 25, 50, 100, 200].map((amount) => (
              <option value={amount} key={amount}>
                {amount ? `Up to $${amount}` : '$0 only'}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="catalogue-service-controls">
        <span>Filters and comparison work from the bundled sample catalogue.</span>
        <button
          className="text-button"
          onClick={() => {
            setSearch('');
            setQuery(defaultQuery());
          }}
        >
          Clear filters
        </button>
      </div>
      <div className="catalogue-status" role="status" aria-live="polite">
        {result.total} plans found{query.q ? ` for ${query.q}` : ''}.
      </div>
      <section aria-label="Product results" aria-busy={false}>
        {result.items.length ? (
          <div className="catalogue-grid">
            {result.items.map((product) => (
              <article className="catalogue-card" key={product.id} aria-label={product.name}>
                <div className="catalogue-card-top">
                  <span className={`product-icon ${product.category.toLowerCase()}`}>
                    <Icon name={product.icon} size={25} />
                  </span>
                  <Badge>{product.category}</Badge>
                </div>
                <h4>{product.name}</h4>
                <p>{product.description}</p>
                <div className="product-price">
                  <strong>{price(product.priceCents)}</strong>
                  <span>/ month · {product.seats} seats</span>
                </div>
                <ul className="product-features">
                  <li>
                    <Icon name="check" size={14} /> CSV export included
                  </li>
                  <li>
                    <Icon name={product.features.api ? 'check' : 'close'} size={14} />{' '}
                    {product.features.api ? 'API access included' : 'API access unavailable'}
                  </li>
                </ul>
                <div className="product-card-actions">
                  <button className="text-button" onClick={() => setDetails(product)}>
                    View {product.name}
                  </button>
                  <label>
                    <input
                      type="checkbox"
                      aria-label={`Compare ${product.name}`}
                      checked={selected.some((item) => item.id === product.id)}
                      onChange={() => toggle(product)}
                    />{' '}
                    Compare
                  </label>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <Empty
            title="No plans match these filters"
            description="Try a different category or budget, or clear your search."
          />
        )}
      </section>
      <div className="catalogue-pagination">
        <span>
          {result.total
            ? `${(result.page - 1) * result.pageSize + 1}–${Math.min(result.page * result.pageSize, result.total)} of ${result.total} plans`
            : '0 plans'}
        </span>
        <label>
          Per page
          <select
            aria-label="Products per page"
            value={query.pageSize}
            onChange={(event) => update({ pageSize: Number(event.target.value) })}
          >
            <option value="6">6</option>
            <option value="12">12</option>
          </select>
        </label>
        <div>
          <button
            className="button ghost small"
            disabled={result.page <= 1}
            onClick={() => setQuery((previous) => ({ ...previous, page: result.page - 1 }))}
          >
            Previous page
          </button>
          <span>
            Page {result.page} of {result.pages}
          </span>
          <button
            className="button ghost small"
            disabled={result.page >= result.pages}
            onClick={() => setQuery((previous) => ({ ...previous, page: result.page + 1 }))}
          >
            Next page
          </button>
        </div>
      </div>
      <div className="comparison-tray">
        <div>
          <strong>{selected.length} / 3 plans selected</strong>
          <span>
            {selected.length
              ? selected.map((product) => product.name).join(' · ')
              : 'Choose two or three plans to compare their features.'}
          </span>
        </div>
        <div>
          <button
            className="text-button"
            disabled={!selected.length}
            onClick={() => {
              setSelected([]);
              setSelectionMessage('Comparison cleared.');
            }}
          >
            Clear comparison
          </button>
          <button
            className="button primary small"
            disabled={selected.length < 2}
            onClick={() => setComparing(true)}
          >
            Compare selected
          </button>
        </div>
      </div>
      <div className="selection-status" role="status">
        {selectionMessage}
      </div>
      {storageIssue && (
        <p className="module-hint" role="alert">
          Comparison choices are available for this session only because browser storage is
          unavailable.
        </p>
      )}
      {details && (
        <ProductDetails
          product={details}
          onClose={() => setDetails(null)}
          onCompare={toggle}
          selected={selected.some((product) => product.id === details.id)}
        />
      )}
      {comparing && (
        <Modal title="Compare selected plans" wide onClose={() => setComparing(false)}>
          <p>Compare the catalogue data for your selected plans. All prices are monthly USD.</p>
          <div className="table-wrap comparison-table">
            <table>
              <caption className="sr-only">Feature comparison of selected software plans</caption>
              <thead>
                <tr>
                  <th scope="col">Feature</th>
                  {selected.map((product) => (
                    <th scope="col" key={product.id}>
                      {product.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[
                  ['Monthly price', ...selected.map((product) => price(product.priceCents))],
                  ['Included seats', ...selected.map((product) => product.seats)],
                  [
                    'CSV export',
                    ...selected.map((product) =>
                      product.features.export ? 'Included' : 'Unavailable',
                    ),
                  ],
                  [
                    'API access',
                    ...selected.map((product) =>
                      product.features.api ? 'Included' : 'Unavailable',
                    ),
                  ],
                  [
                    'Single sign-on',
                    ...selected.map((product) =>
                      product.features.sso ? 'Included' : 'Unavailable',
                    ),
                  ],
                ].map(([label, ...values]) => (
                  <tr key={String(label)}>
                    <th scope="row">{label}</th>
                    {values.map((value, index) => (
                      <td key={selected[index].id}>{value}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="form-actions">
            <button
              className="button ghost"
              onClick={() =>
                downloadCsv(
                  [
                    ['Plan', 'Category', 'Monthly USD', 'Seats', 'API access', 'Single sign-on'],
                    ...selected.map((product) => [
                      product.name,
                      product.category,
                      product.priceCents / 100,
                      product.seats,
                      product.features.api ? 'Included' : 'Unavailable',
                      product.features.sso ? 'Included' : 'Unavailable',
                    ]),
                  ],
                  'product-comparison.csv',
                )
              }
            >
              <Icon name="download" size={17} /> Export comparison
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}

function ProductDetails({
  product,
  onClose,
  onCompare,
  selected,
}: {
  product: Product;
  onClose: () => void;
  onCompare: (product: Product) => void;
  selected: boolean;
}) {
  return (
    <Modal title={product.name} onClose={onClose}>
      <Badge>{product.category}</Badge>
      <p className="product-detail-description">{product.description}</p>
      <dl className="detail-list">
        <div>
          <dt>Monthly price</dt>
          <dd>{price(product.priceCents)} USD</dd>
        </div>
        <div>
          <dt>Included seats</dt>
          <dd>{product.seats}</dd>
        </div>
        <div>
          <dt>API access</dt>
          <dd>{product.features.api ? 'Included' : 'Unavailable'}</dd>
        </div>
        <div>
          <dt>Single sign-on</dt>
          <dd>{product.features.sso ? 'Included' : 'Unavailable'}</dd>
        </div>
      </dl>
      <div className="form-actions">
        <button
          className="button primary"
          onClick={() => {
            onCompare(product);
            onClose();
          }}
        >
          {selected ? 'Remove from comparison' : 'Add to comparison'}
        </button>
      </div>
    </Modal>
  );
}
