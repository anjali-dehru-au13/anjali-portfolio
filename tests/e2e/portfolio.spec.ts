import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  page.on('pageerror', (error) => {
    throw error;
  });
  await page.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (url.hostname !== '127.0.0.1') throw new Error(`Unexpected external request: ${url.origin}`);
    await route.continue();
  });
  await page.goto('/#patients');
});

test('portfolio navigation, themes, resume download, and mobile layout', async ({ page }) => {
  await expect(page.getByRole('heading', { level: 1 })).toContainText('React interfaces for');
  await page.getByRole('button', { name: 'Switch to dark theme' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.getByRole('button', { name: 'Switch to light theme' }).click();
  const download = page.waitForEvent('download');
  await page.getByRole('link', { name: 'Download resume' }).click();
  expect((await download).suggestedFilename()).toBe('Anjali_Dehru_Resume.docx');
  await page.getByRole('button', { name: 'Explore A connected operations workspace' }).click();
  await page.getByRole('tab', { name: 'Tasks', exact: true }).click();
  await expect(page.getByRole('tab', { name: 'Tasks' })).toHaveAttribute('aria-selected', 'true');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    page.viewportSize()!.width,
  );
  await page.getByRole('tab', { name: 'Tasks' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('tab', { name: 'Billing' })).toBeFocused();
});

test('register, edit and persist a patient; link that patient to a task', async ({ page }) => {
  await page.getByRole('button', { name: 'Add patient', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Full name').fill('Aanya Joshi');
  await dialog.getByLabel('Phone number').fill('9000000101');
  await dialog.getByRole('button', { name: 'Register patient', exact: true }).click();
  await expect(dialog.getByRole('alert')).toContainText('already exists');
  await dialog.getByLabel('Phone number').fill('9000000200');
  await dialog.getByRole('button', { name: 'Register patient', exact: true }).click();
  await expect(page.locator('.toast')).toContainText('Patient registered');
  await page.getByRole('searchbox', { name: 'Search patients' }).fill('Aanya');
  await expect(page.getByRole('button', { name: 'Aanya Joshi Added', exact: false })).toBeVisible();
  await page.getByRole('button', { name: 'Edit Aanya Joshi', exact: true }).click();
  await page.getByRole('dialog').getByLabel('Visit reason').fill('Follow-up review');
  await page.getByRole('dialog').getByRole('button', { name: 'Save patient' }).click();
  await page.reload();
  await page.getByRole('searchbox', { name: 'Search patients' }).fill('Aanya');
  await expect(page.getByRole('cell', { name: 'Follow-up review', exact: true })).toBeVisible();
  await page.getByRole('tab', { name: 'Tasks', exact: true }).click();
  await page.getByRole('button', { name: 'Create task', exact: true }).click();
  await page.getByRole('dialog').getByLabel('Task title').fill('Follow up with Aanya');
  await page
    .getByRole('dialog')
    .getByLabel('Patient', { exact: true })
    .selectOption({ label: 'Aanya Joshi' });
  await page.getByRole('dialog').getByRole('button', { name: 'Create task', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'Follow up with Aanya', exact: true }),
  ).toBeVisible();
  await page
    .getByRole('combobox', { name: 'Status for Follow up with Aanya', exact: true })
    .selectOption('Done');
  await expect(
    page
      .getByRole('region', { name: 'Done tasks' })
      .getByRole('heading', { name: 'Follow up with Aanya' }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'List', exact: true }).click();
  await page.getByRole('button', { name: 'Delete task Follow up with Aanya', exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Delete task', exact: true }).click();
  await expect(page.getByRole('cell', { name: 'Follow up with Aanya', exact: false })).toHaveCount(
    0,
  );
});

test('invoice creation, overpayment prevention, partial and final payments, and CSV export', async ({
  page,
}) => {
  await page.getByRole('tab', { name: 'Billing', exact: true }).click();
  await page.getByRole('button', { name: 'New invoice', exact: true }).click();
  let dialog = page.getByRole('dialog');
  await dialog.getByLabel('Patient', { exact: true }).selectOption({ label: 'Maya Shah' });
  await dialog
    .getByRole('textbox', { name: 'Item 1 description', exact: true })
    .fill('Portfolio consultation');
  await dialog.getByRole('spinbutton', { name: 'Item 1 quantity' }).fill('2');
  await dialog.getByRole('spinbutton', { name: 'Item 1 rate' }).fill('500');
  await dialog.getByLabel('Discount (INR)').fill('100');
  await dialog.getByRole('button', { name: 'Create invoice', exact: true }).click();
  const invoiceRow = page
    .getByRole('row')
    .filter({ has: page.getByRole('button', { name: 'INV-1004', exact: true }) });
  await expect(invoiceRow).toContainText('900.00');
  await invoiceRow.getByRole('button', { name: 'Collect payment' }).click();
  dialog = page.getByRole('dialog');
  await dialog.getByLabel('Amount (INR)').fill('1000');
  await dialog.getByRole('button', { name: 'Record payment' }).click();
  await expect(dialog.getByRole('alert')).toContainText('cannot exceed');
  await dialog.getByLabel('Amount (INR)').fill('400');
  await dialog.getByRole('button', { name: 'Record payment' }).click();
  await expect(invoiceRow).toContainText('Part paid');
  await expect(invoiceRow).toContainText('500.00');
  await invoiceRow.getByRole('button', { name: 'Collect payment' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Record payment' }).click();
  await expect(invoiceRow.getByText('Paid', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'INV-1004', exact: true }).click();
  await expect(page.getByRole('dialog')).toContainText('Receipt 2');
  await page.keyboard.press('Escape');
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export CSV' }).click();
  expect((await download).suggestedFilename()).toBe('portfolio-invoices.csv');
  await page.reload();
  await page.getByRole('tab', { name: 'Billing', exact: true }).click();
  await expect(
    page
      .getByRole('row')
      .filter({ has: page.getByRole('button', { name: 'INV-1004', exact: true }) }),
  ).toContainText('Paid');
});

test('column preferences persist; reset requires confirmation and restores records', async ({
  page,
}) => {
  await page.getByRole('button', { name: 'Customize patient columns' }).click();
  await page.getByRole('checkbox', { name: 'Email address' }).uncheck();
  await page.getByRole('button', { name: 'Save preferences' }).click();
  await expect(page.getByRole('columnheader', { name: 'Email', exact: true })).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole('columnheader', { name: 'Email', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Reset demo', exact: true }).click();
  await page.getByRole('button', { name: 'Keep my changes', exact: true }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByRole('tab', { name: 'Tasks', exact: true }).click();
  await page.getByRole('combobox', { name: 'Status for Review lab order' }).selectOption('Done');
  await page.getByRole('button', { name: 'Reset demo', exact: true }).click();
  await page.getByRole('button', { name: 'Reset all demo data', exact: true }).click();
  await expect(page.getByRole('combobox', { name: 'Status for Review lab order' })).toHaveValue(
    'To do',
  );
});

test('malformed saved records recover to a usable demo', async ({ page }) => {
  await page.evaluate(() =>
    localStorage.setItem(
      'anjali-portfolio-demo-v1',
      JSON.stringify({ version: 1, patients: [{}], tasks: [], invoices: [] }),
    ),
  );
  await page.reload();
  await expect(page.getByRole('button', { name: 'Maya Shah Added', exact: false })).toBeVisible();
});

test('all demo views fit small-mobile, tablet, and laptop widths', async ({ page }) => {
  for (const width of [360, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 950 });
    for (const module of ['Patients', 'Tasks', 'Billing']) {
      await page.getByRole('tab', { name: module, exact: true }).click();
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
        `${module} at ${width}px`,
      ).toBeLessThanOrEqual(width);
    }
  }
});
