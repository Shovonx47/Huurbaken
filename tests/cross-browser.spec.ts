import {expect, test, type Page} from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

import type {Locale} from '../src/i18n/config';

import {completeForm, messagesFor, waitForThankYou} from './phase4-helpers';

const DATA_DIR = path.resolve('.data/cross-browser');
const PROJECT_ORDER = [
  'chromium-desktop',
  'firefox-desktop',
  'webkit-desktop',
  'chromium-mobile',
  'firefox-mobile',
  'webkit-mobile',
];

function projectIndex(): number {
  const name = test.info().project.name;
  const index = PROJECT_ORDER.indexOf(name);
  return index === -1 ? 0 : index;
}

async function setClientIp(page: Page, offset: number) {
  await page.context().setExtraHTTPHeaders({
    'x-forwarded-for': `198.19.${projectIndex()}.${offset}`,
  });
}

function leadsFor(email: string): {reference: string}[] {
  const file = path.join(DATA_DIR, 'leads.ndjson');
  if (!fs.existsSync(file)) return [];
  return fs
    .readFileSync(file, 'utf8')
    .split(/\r?\n/)
    .filter(Boolean)
    .map((line) => JSON.parse(line) as {email: string; reference: string})
    .filter((row) => row.email === email.toLowerCase());
}

async function outboxHas(reference: string, timeoutMs = 20_000): Promise<boolean> {
  const dir = path.join(DATA_DIR, 'outbox');
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (fs.existsSync(dir)) {
      const found = fs
        .readdirSync(dir)
        .filter((name) => name.endsWith('.json'))
        .some((name) => name.includes(reference));
      if (found) return true;
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  return false;
}

/**
 * WebKit reports a Next.js RSC route-prefetch that a test navigation aborted
 * mid-flight as "due to access control checks". It is upstream (the prefetch,
 * not the page, fails), the navigation succeeds and no page error is raised.
 * Verified by replaying the same flow without an interrupting navigation, which
 * logs nothing. Only that exact message is ignored.
 */
function isAbortedRscPrefetch(text: string): boolean {
  return text.includes('_rsc=') && text.includes('due to access control checks');
}

test('smoke: home, navigation, language switch, mobile menu and full form', async ({page}) => {
  const consoleErrors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error' && !isAbortedRscPrefetch(message.text())) {
      consoleErrors.push(message.text());
    }
  });
  page.on('pageerror', (error) => consoleErrors.push(error.message));

  const locale: Locale = 'en';
  const messages = messagesFor(locale);
  const isMobile = test.info().project.name.includes('mobile');

  await setClientIp(page, 60);

  // 1. Home renders with its single h1 and the primary navigation.
  await page.goto('/en?quality=low', {waitUntil: 'load'});
  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.locator('header')).toBeVisible();

  // 2. Internal navigation through the locale-aware link.
  if (!isMobile) {
    await page
      .locator('header nav a[href="/en/how-it-works"]')
      .first()
      .click();
    await page.waitForURL('**/en/how-it-works');
    expect((await page.locator('h1').innerText()).length).toBeGreaterThan(5);
  } else {
    await page.goto('/en/how-it-works?quality=low', {waitUntil: 'load'});
  }
  await expect(page.locator('h1')).toHaveCount(1);

  // 3. Language switch, through the header menu or the mobile menu list.
  if (isMobile) {
    await page.getByRole('button', {name: messages.common.menuOpen}).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', {name: 'Deutsch'}).click();
    await page.waitForURL(/\/de\/how-it-works(\?|$)/);
  } else {
    await page.goto('/en?quality=low', {waitUntil: 'load'});
    await page.getByRole('button', {name: messages.common.languageLabel}).click();
    await page.getByRole('menuitem', {name: /Deutsch/}).click();
    await page.waitForURL(/\/de(\?|$)/);
  }
  expect(await page.evaluate(() => document.documentElement.lang)).toBe('de');
  // Let Next.js route prefetches finish before leaving the page, so a Safari
  // prefetch aborted mid-flight is not reported as a console error.
  await page.waitForLoadState('networkidle').catch(() => {});

  // 4. Full lead form happy path with file storage and captured email.
  const email = `xb-${test.info().project.name}-${Date.now()}@example.invalid`;
  await page.goto('/en/get-an-offer?quality=low', {waitUntil: 'load'});
  await page.locator('#lead-propertyType-0').waitFor({state: 'visible'});
  await completeForm(page, locale, {email, city: 'Berlin'});
  const reference = await waitForThankYou(page);

  expect(leadsFor(email)).toHaveLength(1);
  expect(await outboxHas(reference)).toBe(true);

  // 5. The transition overlay must not leave the page stuck.
  await page.waitForLoadState('networkidle').catch(() => {});
  await page.goto('/en?quality=low', {waitUntil: 'load'});
  await page.waitForFunction(() => document.documentElement.dataset.motion === 'idle');
  await expect(page.locator('html')).not.toHaveAttribute('data-watchdog');
  await expect(page.locator('h1')).toBeVisible();

  expect(consoleErrors, `console errors in ${test.info().project.name}`).toEqual([]);
});
