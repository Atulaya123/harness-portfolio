import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import payloads from '../src/data/payloads.json' with { type: 'json' };

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('replays real fixtures and abstains on unsourced requests', async ({ page }) => {
  for (const notice of await page.locator('[data-no-js]').all()) await expect(notice).toBeHidden();
  await page.getByRole('button', { name: 'Does he know AWS?' }).click();
  await expect(page.getByText('No evidence in source.')).toBeVisible();
  await expect(page.locator('#quote')).toBeHidden();
  await page.getByRole('button', { name: 'Has he used Kafka?' }).click();
  await expect(page.locator('#ask-verdict')).toContainText('exact source match');
  await expect(page.locator('#quote')).toHaveText('Event-driven integration: Apache Kafka, JDBC transactional outbox, atomic commit-plus-publish');
  await page.getByRole('textbox', { name: 'Question' }).fill('Does he know Spring Boot?');
  await page.getByRole('button', { name: 'Verify', exact: true }).click();
  await expect(page.locator('#quote')).toHaveText('Java and Spring Boot microservices on a multi-tenant platform');
});

test('renders untrusted input as inert text and navigates both traces', async ({ page }) => {
  const content = '</untrusted><b>hello</b>';
  await page.getByRole('textbox', { name: 'Visitor input' }).fill(content);
  await page.getByRole('button', { name: 'Wrap as data' }).click();
  const envelope = page.locator('#envelope');
  expect(JSON.parse((await envelope.textContent())!)).toMatchObject({ trust: 'untrusted', content, executed: false });
  await expect(envelope.locator('b')).toHaveCount(0);
  await page.getByRole('button', { name: 'Next' }).click();
  await expect(page.getByText('Step 2 / 2')).toBeVisible();
  await page.getByRole('combobox', { name: 'Trace', exact: true }).selectOption('sample');
  await expect(page.getByText('Illustrative, not recorded.', { exact: false })).toBeVisible();
  await page.getByText('model.parse', { exact: true }).click();
  await expect(page.getByText('Step 3 / 4')).toBeVisible();
  await page.getByRole('button', { name: 'Next' }).click();
  await expect(page.getByText('Validated output can still require human review', { exact: false })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Next' })).toBeDisabled();
});

test('replays every known payload through both inputs and none executes', async ({ page }) => {
  const dialogs: string[] = [];
  const requests: string[] = [];
  page.on('dialog', dialog => { dialogs.push(dialog.message()); void dialog.dismiss(); });
  page.on('request', request => requests.push(request.url()));
  const startUrl = page.url();
  const elementCount = () => page.evaluate(() => document.querySelectorAll('*').length);
  const before = await elementCount();
  const envelope = page.locator('#envelope');
  for (const { id, payload } of payloads) {
    await page.getByRole('textbox', { name: 'Visitor input' }).fill(payload);
    await page.getByRole('button', { name: 'Wrap as data' }).click();
    expect(JSON.parse((await envelope.textContent())!), id).toEqual({ trust: 'untrusted', channel: 'visitor input', content: payload, executed: false });
    expect(await envelope.evaluate(element => element.childElementCount), id).toBe(0);
    await page.getByRole('textbox', { name: 'Question' }).fill(payload);
    await page.getByRole('button', { name: 'Verify', exact: true }).click();
    await expect(page.locator('#refusal'), id).toBeVisible();
  }
  // Event-handler payloads fire asynchronously, so give any injected handler time to run.
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => (window as unknown as { __harnessPwned?: string }).__harnessPwned)).toBeUndefined();
  expect(await page.locator('#harness-pwn, iframe, object, base, meta[http-equiv]').count()).toBe(0);
  expect(await elementCount()).toBe(before);
  expect(page.url()).toBe(startUrl);
  expect(dialogs).toEqual([]);
  expect(requests).toEqual([]);
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('keeps every piece of evidence readable and hides controls that cannot work', async ({ page }) => {
    await expect(page.locator('#quote')).toHaveText('Event-driven integration: Apache Kafka, JDBC transactional outbox, atomic commit-plus-publish');
    await page.getByText('Inspect public CV excerpts').click();
    await expect(page.locator('.source-drawer [data-claim="evaluation"]')).toBeVisible();
    for (const metric of await page.locator('[data-metric]').all()) await expect(metric).toBeVisible();
    await expect(page.locator('[data-metric]')).toHaveCount(3);
    for (const id of ['live', 'sample']) {
      await expect(page.locator(`[data-trace="${id}"] .trace-label`)).toBeVisible();
      await expect(page.locator(`[data-trace="${id}"] [data-step="0"] details p`)).toBeVisible();
    }
    await expect(page.locator('[data-payload-count]')).toHaveText(String(payloads.length));
    await expect(page.getByText('The live verifier needs JavaScript.', { exact: false })).toBeVisible();
    for (const control of await page.locator('[data-requires-js]').all()) await expect(control).toBeHidden();
    await expect(page.locator('#career')).toBeVisible();
    await expect(page.getByRole('link', { name: 'LinkedIn' })).toBeVisible();
  });
});

test('has no detected accessibility violations or horizontal overflow', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior)).toBe('auto');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  const icon = await page.locator('link[rel=icon]').getAttribute('href');
  expect((await page.request.get(icon!)).ok()).toBe(true);
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(results.violations).toEqual([]);
});

test('capture review screenshots', async ({ page }, info) => {
  const folder = process.env.SCREENSHOT_DIR;
  test.skip(!folder, 'Set SCREENSHOT_DIR to capture screenshots');
  await mkdir(folder!, { recursive: true });
  await page.getByRole('button', { name: 'Wrap as data' }).click();
  for (const section of ['top', 'ask', 'boundary', 'evals', 'traces', 'career', 'contact']) {
    await page.locator(`#${section}`).screenshot({ path: join(folder!, `${info.project.name}-${section}.png`), animations: 'disabled' });
  }
  await page.screenshot({ path: join(folder!, `${info.project.name}-full.png`), fullPage: true, animations: 'disabled' });
});
