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
  await page.goto('/');
});

test('curated case studies explain the experience and open the relevant working demo', async ({
  page,
}) => {
  await expect(page.locator('#work .project-card')).toHaveCount(4);
  await page.getByRole('button', { name: 'Read case study', exact: true }).nth(1).click();
  await expect(page.getByRole('dialog')).toContainText('local event simulator');
  await expect(page.getByRole('dialog')).toContainText('client ID');
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Open this demo', exact: true })
    .click();
  await expect(page.getByRole('tab', { name: 'Inbox', exact: true })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  await expect(page.getByRole('heading', { name: 'Messaging inbox', exact: true })).toBeVisible();
});

test('reply drafts survive thread changes and reload; failed messages retry without duplication', async ({
  page,
}) => {
  await page.getByRole('tab', { name: 'Inbox', exact: true }).click();
  await page.getByRole('button', { name: 'Open conversation with Maya Shah', exact: true }).click();
  await page
    .getByRole('textbox', { name: 'Reply message', exact: true })
    .fill('Maya draft is retained');
  if (await page.getByRole('button', { name: 'Conversations', exact: true }).isVisible())
    await page.getByRole('button', { name: 'Conversations', exact: true }).click();
  await page
    .getByRole('button', { name: 'Open conversation with Arjun Mehta', exact: true })
    .click();
  await page
    .getByRole('textbox', { name: 'Reply message', exact: true })
    .fill('Arjun has a different draft');
  await page.reload();
  await page.getByRole('button', { name: 'Open conversation with Maya Shah', exact: true }).click();
  await expect(page.getByRole('textbox', { name: 'Reply message', exact: true })).toHaveValue(
    'Maya draft is retained',
  );
  await page.getByRole('checkbox', { name: 'Fail next delivery' }).check();
  await page.getByRole('button', { name: 'Send reply', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Delivery failed');
  await page.getByRole('button', { name: 'Retry message', exact: true }).click();
  await expect(page.getByRole('article', { name: 'Outgoing message', exact: true })).toHaveCount(1);
  await expect(page.getByRole('article', { name: 'Outgoing message', exact: true })).toContainText(
    'Sent',
  );
  await page.getByRole('button', { name: 'Internal note', exact: true }).click();
  await page
    .getByRole('textbox', { name: 'Internal note text', exact: true })
    .fill('Please review before the appointment.');
  await page.getByRole('button', { name: 'Save note', exact: true }).click();
  await expect(page.getByRole('article', { name: 'Internal note', exact: true })).toContainText(
    'visible to the team',
  );
});

test('incoming events reopen a resolved conversation and update unread counts', async ({
  page,
}) => {
  await page.getByRole('tab', { name: 'Inbox', exact: true }).click();
  await page.getByRole('button', { name: 'Simulate incoming', exact: true }).click();
  await page.getByRole('dialog').getByLabel('Incoming conversation').selectOption('thread-rohan');
  await page
    .getByRole('dialog')
    .getByRole('textbox', { name: 'Incoming message', exact: true })
    .fill('A new question after resolution.');
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Receive message', exact: true })
    .click();
  await page
    .getByRole('combobox', { name: 'Conversation filter', exact: true })
    .selectOption('Unread');
  const thread = page.getByRole('button', {
    name: 'Open conversation with Rohan Desai',
    exact: true,
  });
  await expect(thread.getByLabel('1 unread messages')).toBeVisible();
  await thread.click();
  await expect(page.getByRole('log', { name: 'Conversation messages' })).toContainText(
    'A new question after resolution.',
  );
  await expect(
    page.getByRole('button', { name: 'Resolve conversation', exact: true }),
  ).toBeEnabled();
});

test('campaign editor previews safely, preserves saved drafts and exports HTML', async ({
  page,
}) => {
  await page.getByRole('tab', { name: 'Campaigns', exact: true }).click();
  await page
    .getByRole('textbox', { name: 'Headline', exact: true })
    .fill('<script>window.untrusted = true</script>');
  await expect(
    page.frameLocator('iframe[title="Email preview"]').getByRole('heading', { level: 1 }),
  ).toHaveText('<script>window.untrusted = true</script>');
  await page
    .getByRole('textbox', { name: 'Button destination', exact: true })
    .fill('javascript:alert(1)');
  await page.getByRole('button', { name: 'Export HTML', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('must start with');
  await page
    .getByRole('textbox', { name: 'Button destination', exact: true })
    .fill('https://example.com/safe');
  await page
    .getByRole('textbox', { name: 'Headline', exact: true })
    .fill('A preview worth reviewing');
  await page.getByRole('button', { name: 'Mobile', exact: true }).click();
  await page.getByRole('button', { name: 'Save draft', exact: true }).click();
  await page.reload();
  await expect(page.getByRole('textbox', { name: 'Headline', exact: true })).toHaveValue(
    'A preview worth reviewing',
  );
  const pending = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export HTML', exact: true }).click();
  const download = await pending;
  expect(download.suggestedFilename()).toBe('campaign-preview.html');
  const html = await readFile((await download.path())!, 'utf8');
  expect(html).toContain('A preview worth reviewing');
  expect(html).not.toContain('<script>');
  expect(html).toContain('Content-Security-Policy');
});

test('switching campaigns confirms before discarding edits; observer cannot edit', async ({
  page,
}) => {
  await page.getByRole('tab', { name: 'Campaigns', exact: true }).click();
  await page.getByRole('textbox', { name: 'Headline', exact: true }).fill('Unsaved content');
  await page.getByRole('combobox', { name: 'Select campaign' }).selectOption('campaign-newsletter');
  await page.getByRole('button', { name: 'Keep editing', exact: true }).click();
  await expect(page.getByRole('textbox', { name: 'Headline', exact: true })).toHaveValue(
    'Unsaved content',
  );
  await page.getByRole('combobox', { name: 'Select campaign' }).selectOption('campaign-newsletter');
  await page.getByRole('button', { name: 'Discard and switch', exact: true }).click();
  await expect(page.getByRole('textbox', { name: 'Headline', exact: true })).toHaveValue(
    'A few things worth sharing.',
  );
  await page.getByRole('combobox', { name: 'Demo role' }).selectOption('Observer');
  await expect(page.getByRole('textbox', { name: 'Headline', exact: true })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Export HTML', exact: true })).toBeEnabled();
});

test('new tools have no detected WCAG A/AA violations in their default state', async ({ page }) => {
  for (const module of ['Inbox', 'Campaigns']) {
    await page.getByRole('tab', { name: module, exact: true }).click();
    await page.getByRole('tabpanel').locator('.module-heading').waitFor();
    if (module === 'Inbox')
      await page
        .getByRole('button', { name: 'Open conversation with Maya Shah', exact: true })
        .click();
    const results = await new AxeBuilder({ page })
      .include('.demo-content')
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
      .analyze();
    expect(results.violations, `${module} accessibility`).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      page.viewportSize()!.width,
    );
  }
});
