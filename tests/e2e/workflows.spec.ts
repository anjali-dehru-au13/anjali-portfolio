import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  page.on('pageerror', (error) => {
    throw error;
  });
  await page.route('**/*', async (route) => {
    if (new URL(route.request().url()).hostname !== '127.0.0.1')
      throw new Error('Unexpected external request');
    await route.continue();
  });
  await page.goto('/#schedule');
});

test('booking rejects conflicts, preserves failed drafts, retries once, and records one activity', async ({
  page,
}) => {
  await page.getByRole('checkbox', { name: 'Simulate failure on next save' }).check();
  await page.getByRole('button', { name: 'Book appointment', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Appointment patient').selectOption('pt-2');
  await dialog.getByLabel('Visit time').fill('09:45');
  await dialog.getByLabel('Visit reason').fill('Schedule recovery walkthrough');
  await dialog.getByRole('button', { name: 'Book visit', exact: true }).click();
  await expect(dialog.getByRole('alert')).toContainText('already has an appointment');
  await dialog.getByLabel('Visit time').fill('14:00');
  await dialog.getByRole('button', { name: 'Book visit', exact: true }).click();
  await expect(dialog.getByRole('alert')).toContainText('nothing was saved');
  await expect(dialog.getByLabel('Visit reason')).toHaveValue('Schedule recovery walkthrough');
  await dialog.getByRole('button', { name: 'Retry save', exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await expect(
    page.getByRole('cell', { name: 'Schedule recovery walkthrough', exact: true }),
  ).toHaveCount(1);
  await page.getByRole('tab', { name: 'Activity', exact: true }).click();
  await expect(page.getByRole('row').filter({ hasText: 'Created' })).toHaveCount(1);
  await page.reload();
  await expect(page.getByRole('row').filter({ hasText: 'Created' })).toHaveCount(1);
});

test('queue advances allowed states and retains completed visits', async ({ page }) => {
  await page.getByRole('button', { name: 'Queue', exact: true }).click();
  const booked = page.getByRole('region', { name: 'Booked queue' });
  await booked.getByRole('button', { name: 'Check in', exact: true }).click();
  const waiting = page
    .getByRole('region', { name: 'Checked in queue' })
    .locator('article')
    .filter({ hasText: 'Maya Shah' });
  await waiting.getByRole('button', { name: 'Start consultation', exact: true }).click();
  const active = page
    .getByRole('region', { name: 'In consultation queue' })
    .locator('article')
    .filter({ hasText: 'Maya Shah' });
  await active.getByRole('button', { name: 'Complete visit', exact: true }).click();
  const completed = page
    .getByRole('region', { name: 'Completed queue' })
    .locator('article')
    .filter({ hasText: 'Maya Shah' });
  await expect(completed).toBeVisible();
  await expect(completed.getByRole('button')).toHaveCount(0);
  await page.getByRole('tab', { name: 'Activity', exact: true }).click();
  await expect(
    page.getByRole('cell', { name: 'In consultation → Completed', exact: true }),
  ).toBeVisible();
});

test('queue cards drag only to allowed next stages', async ({ page }, testInfo) => {
  test.skip(
    testInfo.project.name.includes('mobile'),
    'Native HTML drag is a desktop pointer interaction; mobile uses queue buttons.',
  );
  await page.getByRole('button', { name: 'Queue', exact: true }).click();
  const card = (status: string) =>
    page
      .getByRole('region', { name: `${status} queue` })
      .locator('article')
      .filter({ hasText: 'Maya Shah' });
  const completed = page.getByRole('region', { name: 'Completed queue' });
  await card('Booked').dragTo(completed);
  await expect(card('Booked')).toBeVisible();
  await card('Booked').dragTo(page.getByRole('region', { name: 'Checked in queue' }));
  await expect(card('Checked in')).toHaveAttribute('draggable', 'true');
  await card('Checked in').dragTo(page.getByRole('region', { name: 'In consultation queue' }));
  await expect(card('In consultation')).toHaveAttribute('draggable', 'true');
  await card('In consultation').dragTo(completed);
  await expect(card('Completed')).toBeVisible();
  await expect(card('Completed')).toHaveAttribute('draggable', 'false');
});

test('read-only and receptionist roles block financial mutations while preserving inspection', async ({
  page,
}) => {
  await page.getByRole('combobox', { name: 'Demo role' }).selectOption('Observer');
  await expect(page.getByRole('button', { name: 'Book appointment', exact: true })).toBeDisabled();
  await page.getByRole('tab', { name: 'Patients', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Add patient', exact: true })).toBeDisabled();
  await page.getByRole('searchbox', { name: 'Search patients' }).fill('Maya');
  await expect(page.getByRole('button', { name: 'Maya Shah Added', exact: false })).toBeVisible();
  await page.getByRole('tab', { name: 'Tasks', exact: true }).click();
  await expect(page.getByRole('combobox', { name: 'Status for Review lab order' })).toBeDisabled();
  await page.getByRole('tab', { name: 'Billing', exact: true }).click();
  await expect(page.getByRole('button', { name: 'New invoice', exact: true })).toBeDisabled();
  await page.getByRole('combobox', { name: 'Demo role' }).selectOption('Receptionist');
  await expect(page.getByRole('button', { name: 'New invoice', exact: true })).toBeDisabled();
  await page.getByRole('tab', { name: 'Schedule', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Book appointment', exact: true })).toBeEnabled();
  await page.reload();
  await expect(page.getByRole('combobox', { name: 'Demo role' })).toHaveValue('Receptionist');
});

test('reports reconcile payments and reject reversed date ranges', async ({ page }) => {
  await page.getByRole('tab', { name: 'Reports', exact: true }).click();
  await expect(page.getByRole('img', { name: /UPI:.*1,000/ })).toBeVisible();
  await page.getByLabel('Report from').fill('2027-01-01');
  await page.getByLabel('Report to').fill('2026-01-01');
  await expect(page.getByRole('alert')).toContainText('valid date range');
  await expect(page.getByRole('button', { name: 'Export report' })).toBeDisabled();
  await page.getByRole('button', { name: 'Today', exact: true }).click();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export report' }).click();
  expect((await download).suggestedFilename()).toBe('practice-insights.csv');
});

test('all nine modules fit a narrow screen and keyboard navigation reaches every tab', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 900 });
  for (const module of [
    'Products',
    'Patients',
    'Tasks',
    'Billing',
    'Schedule',
    'Reports',
    'Activity',
    'Inbox',
    'Campaigns',
  ]) {
    await page.getByRole('tab', { name: module, exact: true }).click();
    await page.getByRole('tabpanel').locator('.module-heading').waitFor();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
      module,
    ).toBeLessThanOrEqual(360);
  }
  await page.getByRole('tab', { name: 'Activity', exact: true }).focus();
  await page.keyboard.press('Home');
  await expect(page.getByRole('tab', { name: 'Products', exact: true })).toBeFocused();
  await page.keyboard.press('End');
  await expect(page.getByRole('tab', { name: 'Activity', exact: true })).toBeFocused();
});

test('rescheduling and confirmed cancellation release a reusable appointment slot', async ({
  page,
}) => {
  const maya = page.getByRole('row').filter({ hasText: 'Maya Shah' });
  await maya.getByRole('button', { name: 'Reschedule', exact: true }).click();
  await page.getByRole('dialog').getByLabel('Visit time').fill('14:00');
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Save new time', exact: true })
    .click();
  await expect(maya).toContainText('14:00');
  await maya.getByRole('button', { name: 'Cancel visit', exact: true }).click();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Keep appointment', exact: true })
    .click();
  await expect(maya).toContainText('Booked');
  await maya.getByRole('button', { name: 'Cancel visit', exact: true }).click();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Confirm cancellation', exact: true })
    .click();
  await expect(maya).toContainText('Cancelled');
  await page.getByRole('button', { name: 'Book appointment', exact: true }).click();
  await page.getByRole('dialog').getByLabel('Visit reason').fill('Released slot reused');
  await page.getByRole('dialog').getByRole('button', { name: 'Book visit', exact: true }).click();
  await expect(page.getByRole('cell', { name: 'Released slot reused', exact: true })).toBeVisible();
});
