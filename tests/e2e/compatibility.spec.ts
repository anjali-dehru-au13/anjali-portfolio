import { test, expect } from '@playwright/test';

test('portfolio and every demo fit phone, tablet and desktop widths', async ({ page }) => {
  test.setTimeout(120_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/');
  for (const width of [320, 375, 768, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    for (const name of [
      'Products',
      'Inbox',
      'Campaigns',
      'Patients',
      'Tasks',
      'Billing',
      'Schedule',
      'Reports',
      'Activity',
    ]) {
      await page.getByRole('tab', { name, exact: true }).click();
      await expect(page.getByRole('tabpanel').locator('.module-heading')).toBeVisible();
      const measured = await page.evaluate(() => ({
        page: document.documentElement.scrollWidth,
        viewport: document.documentElement.clientWidth,
      }));
      expect(measured.page, `${name} at ${width}px`).toBeLessThanOrEqual(measured.viewport);
    }
  }
  expect(errors).toEqual([]);
});

test('keyboard navigation, dialogs and theme work across engines', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Switch to dark theme' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.getByRole('tab', { name: 'Tasks' }).focus();
  await page.keyboard.press('End');
  await expect(page.getByRole('tab', { name: 'Activity' })).toBeFocused();
  await page.getByRole('button', { name: 'Read engineering case study' }).first().click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
});
