import { readFile } from 'node:fs/promises';
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.beforeEach(async ({ page }) => {
  page.on('pageerror', (error) => {
    throw error;
  });
  await page.route('**/*', async (route) => {
    if (new URL(route.request().url()).hostname !== '127.0.0.1')
      throw new Error('Unexpected external request');
    await route.continue();
  });
  await page.goto('/#catalogue');
});

test('bundled products filter, paginate and restore URL state', async ({ page }) => {
  await expect(page.getByRole('article', { name: /.* (Starter|Team|Scale)$/ })).toHaveCount(6);
  await page.getByRole('button', { name: 'Next page' }).click();
  await expect(page.getByText('Page 2 of 4', { exact: true })).toBeVisible();
  await page.getByRole('searchbox', { name: 'Search tools' }).fill('Inkspace');
  await expect(page.getByRole('article', { name: /^Inkspace / })).toHaveCount(3);
  await page.getByRole('combobox', { name: 'Product category' }).selectOption('Design');
  await page.getByRole('combobox', { name: 'Sort products' }).selectOption('price-asc');
  await page.reload();
  await expect(page.getByRole('searchbox', { name: 'Search tools' })).toHaveValue('Inkspace');
  await expect(page.getByRole('article', { name: /^Inkspace / }).first()).toHaveAccessibleName(
    'Inkspace Starter',
  );
  await page.getByRole('combobox', { name: 'Maximum monthly price' }).selectOption('0');
  await expect(page.getByRole('heading', { name: 'No plans match these filters' })).toBeVisible();
});

test('comparison persists, limits selection and exports selected values', async ({ page }) => {
  const boxes = page.getByRole('checkbox', { name: /^Compare / });
  for (let index = 0; index < 3; index++) await boxes.nth(index).check();
  await boxes.nth(3).click();
  await expect(boxes.nth(3)).not.toBeChecked();
  await page.reload();
  await expect(page.getByRole('checkbox', { name: /^Compare / }).nth(0)).toBeChecked();
  await page.getByRole('button', { name: 'Compare selected' }).click();
  await expect(page.getByRole('dialog')).toContainText('Single sign-on');
  const event = page.waitForEvent('download');
  await page.getByRole('dialog').getByRole('button', { name: 'Export comparison' }).click();
  const download = await event;
  const path = await download.path();
  expect(path).not.toBeNull();
  const csv = await readFile(path!, 'utf8');
  expect(csv).toContain('Buildlane');
  expect(csv).toContain('Monthly USD');
});

test('details show the selected sample record without an API request', async ({ page }) => {
  const apiRequests: string[] = [];
  page.on('request', (request) => {
    if (new URL(request.url()).pathname.startsWith('/api/')) apiRequests.push(request.url());
  });
  await page.getByRole('button', { name: 'View Buildlane Scale' }).click();
  await expect(page.getByRole('dialog')).toContainText('Single sign-on');
  await page.keyboard.press('Escape');
  await page.getByRole('searchbox', { name: 'Search tools' }).fill('Metricdesk');
  await expect(page.getByRole('article', { name: /^Metricdesk / })).toHaveCount(3);
  expect(apiRequests).toEqual([]);
});

test('product comparison has no detected WCAG A/AA violations and fits a narrow viewport', async ({
  page,
}) => {
  const results = await new AxeBuilder({ page })
    .include('.demo-content')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
    .analyze();
  expect(results.violations).toEqual([]);
  await page.setViewportSize({ width: 360, height: 900 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});
