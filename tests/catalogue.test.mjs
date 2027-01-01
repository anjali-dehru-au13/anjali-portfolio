import test from 'node:test';
import assert from 'node:assert/strict';
import { products, queryCatalogue } from '../shared/catalogueData.mjs';
import { catalogueSearch, parseCatalogueQuery } from '../shared/catalogue.mjs';

test('catalogue applies search, category, budget and sorting before pagination', () => {
  const result = queryCatalogue('category=Design&sort=price-asc&maxPrice=50&pageSize=6');
  assert.ok(result.items.length > 0);
  assert.ok(
    result.items.every((product) => product.category === 'Design' && product.priceCents <= 5000),
  );
  assert.deepEqual(
    result.items.map((p) => p.priceCents),
    [...result.items.map((p) => p.priceCents)].sort((a, b) => a - b),
  );
  const search = queryCatalogue('q=flowboard');
  assert.equal(search.total, 3);
  assert.ok(search.items.every((product) => product.name.startsWith('Flowboard')));
});

test('pagination is deterministic, clamped, and does not overlap adjacent pages', () => {
  const first = queryCatalogue('page=1');
  const second = queryCatalogue('page=2');
  assert.equal(first.total, products.length);
  assert.equal(first.items.length, 6);
  assert.equal(
    first.items.filter((product) => second.items.some((other) => other.id === product.id)).length,
    0,
  );
  const last = queryCatalogue('page=999');
  assert.equal(last.page, last.pages);
  assert.deepEqual(queryCatalogue('q=does-not-exist').items, []);
});

test('URL query parser bounds untrusted values and round-trips supported filters', () => {
  assert.deepEqual(
    parseCatalogueQuery('page=-1&pageSize=500&maxPrice=-4&category=Unknown&sort=script'),
    parseCatalogueQuery(''),
  );
  const query = parseCatalogueQuery(
    'q=Inkspace&category=Design&sort=price-desc&page=2&pageSize=12&maxPrice=100',
  );
  assert.deepEqual(parseCatalogueQuery(catalogueSearch(query)), query);
  assert.equal(parseCatalogueQuery('q=' + 'x'.repeat(200)).q.length, 80);
});
