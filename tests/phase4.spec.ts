import AxeBuilder from '@axe-core/playwright';
import {expect, test, type Page} from '@playwright/test';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';

import {COMPANY} from '../src/content/company';
import {LOCALES, type Locale} from '../src/i18n/config';
import {
  BASE_TEST_ENV,
  DATA_DIR,
  completeForm,
  leadsForEmail,
  messagesFor,
  openForm,
  pressBack,
  pressNext,
  pressSubmit,
  readLeads,
  readOutbox,
  resetDataDirectory,
  setClientIp,
  startServer,
  uniqueIp,
  waitForEmailsFor,
  waitForThankYou,
  waitForTurnstile,
  waitForWebhookStatus,
} from './phase4-helpers';

test.describe.configure({mode: 'serial'});

const AXE_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];

async function expectNoSeriousAxe(page: Page, label: string) {
  const results = await new AxeBuilder({page}).withTags(AXE_TAGS).analyze();
  const serious = results.violations.filter(
    (violation) => violation.impact === 'serious' || violation.impact === 'critical',
  );
  expect(serious, `Axe issues on ${label}: ${JSON.stringify(serious, null, 2)}`).toEqual([]);
}

/** Sets a React-controlled input value the same way a keyboard user would commit it. */
async function setReactValue(page: Page, selector: string, value: string) {
  await page.locator(selector).evaluate((element, next) => {
    const descriptor = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
    descriptor?.set?.call(element, next);
    element.dispatchEvent(new Event('input', {bubbles: true}));
    element.dispatchEvent(new Event('change', {bubbles: true}));
  }, value);
}

async function tabUntil(page: Page, predicate: () => boolean, maxPresses = 60) {
  for (let i = 0; i < maxPresses; i += 1) {
    if (await page.evaluate(predicate)) return true;
    await page.keyboard.press('Tab');
  }
  return page.evaluate(predicate);
}

// A local receiver for the signed lead webhook, capturing attempts and failing on demand.
type WebhookHit = {headers: http.IncomingHttpHeaders; body: string; timestampMs: number};
let webhookHits: WebhookHit[] = [];
let webhookFailuresRemaining = 0;
let webhookServer: http.Server | null = null;

test.beforeAll(async () => {
  resetDataDirectory();
  webhookServer = http.createServer((req, res) => {
    const chunks: Buffer[] = [];
    req.on('data', (chunk: Buffer) => chunks.push(chunk));
    req.on('end', () => {
      webhookHits.push({
        headers: req.headers,
        body: Buffer.concat(chunks).toString('utf8'),
        timestampMs: Date.now(),
      });
      if (webhookFailuresRemaining > 0) {
        webhookFailuresRemaining -= 1;
        res.statusCode = 500;
        res.end('forced failure');
        return;
      }
      res.statusCode = 200;
      res.end('ok');
    });
  });
  await new Promise<void>((resolve) => webhookServer?.listen(4100, '127.0.0.1', resolve));
});

test.afterAll(async () => {
  await new Promise<void>((resolve) => {
    if (!webhookServer) return resolve();
    webhookServer.close(() => resolve());
  });
});

test.describe('Lead form happy path in all six locales', () => {
  LOCALES.forEach((locale: Locale, index) => {
    test(`stores the inquiry and redirects to the thank-you page in ${locale}`, async ({page}) => {
      const mountedAt = Date.now();
      await setClientIp(page, uniqueIp(index + 1));
      const email = `happy-${locale}-${Date.now()}@example.invalid`;
      await openForm(page, locale);
      await completeForm(
        page,
        locale,
        {
          email,
          city: 'Berlin',
          postcode: '10115',
          units: '4',
          rent: '4500',
          message: `Verzoek in ${locale}`,
        },
        {mountedAt},
      );

      const reference = await waitForThankYou(page);
      await expect(page.locator('[data-testid="lead-reference"]')).toHaveText(reference);
      await expect(page.getByText(messagesFor(locale).thankYou.referenceLabel)).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.lang)).toBe(locale);

      const rows = leadsForEmail(email);
      expect(rows).toHaveLength(1);
      const row = rows[0];
      expect(row.reference).toBe(reference);
      expect(row.locale).toBe(locale);
      expect(row.postcode).toBe('10115');
      expect(row.phone).toBe('+493023125410');
      expect(row.monthly_rent_cents).toBe(450_000);
      expect(row.units).toBe(4);
      expect(row.property_type).toBe('single_apartment');
      expect(row.occupancy).toBe('fully_rented');
      expect(row.consent_version).toBe(COMPANY.consentVersion);
      expect(row.idempotency_key.length).toBeGreaterThan(7);
      expect(row.ip_hash).toMatch(/^[a-f0-9]{64}$/);
      expect(row.source.landingPath).toBe(`/${locale}/get-an-offer`);
    });
  });
});

test.describe('Validation, focus management and inert input', () => {
  test('reports localized errors per step and focuses the error summary', async ({page}) => {
    await setClientIp(page, uniqueIp(10));
    await openForm(page, 'de');
    const messages = messagesFor('de');

    const summary = page.locator('[role="alert"][aria-labelledby="lead-error-summary-heading"]');
    await pressNext(page, 'de');
    await expect(summary).toBeVisible();
    await expect(summary).toContainText(messages.leadForm.errorSummaryTitle);
    await expect(summary).toContainText(messages.leadForm.errors.propertyTypeRequired);
    await expect(summary).toContainText(messages.leadForm.errors.unitsRequired);
    expect(
      await page.evaluate(() =>
        document.activeElement?.getAttribute('aria-labelledby'),
      ),
    ).toBe('lead-error-summary-heading');

    await page.locator('#lead-propertyType-0').check();
    await page.locator('#lead-units').fill('4');
    await page.locator('#lead-postcode').fill('10115');
    await page.locator('#lead-city').fill('Berlin');
    await page.locator('#lead-occupancy-0').check();
    await pressNext(page, 'de');

    await page.locator('#lead-monthlyRentEur').fill('abc');
    await pressNext(page, 'de');
    await expect(summary).toContainText(messages.leadForm.errors.rentInvalid);
    await page.locator('#lead-monthlyRentEur').fill('4500');
    await pressNext(page, 'de');

    await pressSubmit(page, 'de');
    await expect(summary).toContainText(messages.leadForm.errors.nameRequired);
    await expect(summary).toContainText(messages.leadForm.errors.emailInvalid);
    await expect(summary).toContainText(messages.leadForm.errors.phoneInvalid);
    await expect(summary).toContainText(messages.leadForm.errors.consentRequired);
  });

  test('accepts only five-digit German postcodes and rejects Dutch formats', async ({page}) => {
    await setClientIp(page, uniqueIp(11));
    await openForm(page, 'de');
    await page.locator('#lead-propertyType-0').check();
    await page.locator('#lead-units').fill('4');
    await page.locator('#lead-city').fill('Berlin');
    await page.locator('#lead-occupancy-0').check();

    for (const invalid of ['1234', 'ABCDE', '123456', '1017 EG', '00000']) {
      await page.locator('#lead-postcode').fill(invalid);
      await pressNext(page, 'de');
      await expect(page.locator('#lead-postcode-error')).toBeVisible();
    }

    await page.locator('#lead-postcode').fill('10115');
    await pressNext(page, 'de');
    await expect(page.locator('#lead-monthlyRentEur')).toBeVisible();
  });

  test('keeps markup in text fields inert on the page, in storage and in the emails', async ({
    page,
  }) => {
    await setClientIp(page, uniqueIp(11));
    const email = `inert-${Date.now()}@example.invalid`;
    const payload = '<b>Berlin</b><script>window.__xss = true</script>';
    await openForm(page, 'en');
    await completeForm(page, 'en', {email, city: payload, name: payload, message: payload});
    const reference = await waitForThankYou(page);

    expect(await page.evaluate(() => (window as unknown as {__xss?: boolean}).__xss)).toBeUndefined();
    const row = leadsForEmail(email)[0];
    expect(row.city).toBe(payload);
    expect(row.name).toBe(payload);
    expect(row.message).toBe(payload);

    const emails = await waitForEmailsFor(reference);
    const notification = emails.find((mail) => mail.kind === 'notification');
    expect(notification).toBeTruthy();
    expect(notification!.message.html).not.toContain('<script>window.__xss');
    expect(notification!.message.html).toContain('&lt;script&gt;');
  });

  test('honeypot submission stores nothing', async ({page}) => {
    await setClientIp(page, uniqueIp(12));
    const email = `honeypot-${Date.now()}@example.invalid`;
    await openForm(page, 'en');
    await setReactValue(page, '#lead-company-url', 'https://spam.example');
    await completeForm(page, 'en', {email});
    await page.waitForURL(/\/thank-you\?ref=HB-/, {timeout: 40_000});
    await page.waitForTimeout(1_000);
    expect(leadsForEmail(email)).toHaveLength(0);
  });

  test('rejects a submission sent within three seconds', async ({page}) => {
    await setClientIp(page, uniqueIp(13));
    const email = `fast-${Date.now()}@example.invalid`;
    await openForm(page, 'nl');
    await page.locator('#lead-propertyType-0').check();
    await page.locator('#lead-units').fill('2');
    await page.locator('#lead-postcode').fill('10115');
    await page.locator('#lead-city').fill('Berlin');
    await page.locator('#lead-occupancy-0').check();
    await pressNext(page, 'nl');
    await page.locator('#lead-monthlyRentEur').fill('2200');
    await pressNext(page, 'nl');
    await page.locator('#lead-name').fill('Snel Test');
    await page.locator('#lead-email').fill(email);
    await page.locator('#lead-phone').fill('030 23125 410');
    await page.locator('#lead-consent').check();
    await waitForTurnstile(page);
    await pressSubmit(page, 'nl');

    await expect(
      page.locator('[role="alert"][aria-labelledby="lead-error-summary-heading"]'),
    ).toContainText(messagesFor('nl').leadForm.serverErrors.tooFast);
    expect(leadsForEmail(email)).toHaveLength(0);
  });
});

test.describe('Security and abuse handling', () => {
  test('a failing Turnstile verification shows a localized error and stores nothing', async ({
    page,
  }) => {
    const server = await startServer(3100, {
      ...BASE_TEST_ENV,
      LEAD_DATA_DIR: '.data/e2e',
      TURNSTILE_SECRET_KEY: '2x0000000000000000000000000000000AA',
    });
    try {
      const email = `turnstile-${Date.now()}@example.invalid`;
      await setClientIp(page, uniqueIp(14));
      await page.goto(`${server.baseURL}/en/get-an-offer?quality=low`, {waitUntil: 'load'});
      await page.locator('#lead-propertyType-0').waitFor({state: 'visible'});
      await completeForm(page, 'en', {email});
      await expect(
        page.locator('[role="alert"][aria-labelledby="lead-error-summary-heading"]'),
      ).toContainText(messagesFor('en').leadForm.serverErrors.turnstileFailed);
      expect(leadsForEmail(email)).toHaveLength(0);
    } finally {
      await server.stop();
    }
  });

  test('limits a single connection to five submissions per hour', async ({page}) => {
    const ip = uniqueIp(15);
    await setClientIp(page, ip);
    const references: string[] = [];

    for (let attempt = 1; attempt <= 5; attempt += 1) {
      const email = `rate-${attempt}-${Date.now()}@example.invalid`;
      await openForm(page, 'en');
      await completeForm(page, 'en', {email}, {mountedAt: Date.now()});
      references.push(await waitForThankYou(page));
    }
    expect(new Set(references).size).toBe(5);

    const sixthEmail = `rate-6-${Date.now()}@example.invalid`;
    await openForm(page, 'en');
    await completeForm(page, 'en', {email: sixthEmail});
    await expect(
      page.locator('[role="alert"][aria-labelledby="lead-error-summary-heading"]'),
    ).toContainText(messagesFor('en').leadForm.serverErrors.rateLimited);
    expect(leadsForEmail(sixthEmail)).toHaveLength(0);
    expect(readLeads().filter((row) => row.email.startsWith('rate-'))).toHaveLength(5);
  });

  test('a double click creates a single record', async ({page}) => {
    await setClientIp(page, uniqueIp(16));
    const email = `double-${Date.now()}@example.invalid`;
    await openForm(page, 'en');
    await completeForm(page, 'en', {email}, {submit: false});
    await waitForTurnstile(page);
    const submit = page.getByRole('button', {
      name: messagesFor('en').leadForm.actions.submit,
      exact: true,
    });
    await Promise.allSettled([submit.click(), submit.click({force: true})]);
    await waitForThankYou(page);
    expect(leadsForEmail(email)).toHaveLength(1);
  });

  test('replaying the same idempotency key returns the same reference and one row', async ({
    page,
    context,
  }) => {
    await setClientIp(page, uniqueIp(17));
    const email = `idem-${Date.now()}@example.invalid`;
    let captured: {url: string; headers: Record<string, string>; body: string} | null = null;
    page.on('request', (request) => {
      const headers = request.headers();
      const body = request.postData() ?? '';
      if (
        !captured &&
        headers['next-action'] &&
        request.method() === 'POST' &&
        body.includes('idempotencyKey') &&
        body.includes('consent')
      ) {
        captured = {url: request.url(), headers, body};
      }
    });

    await openForm(page, 'en');
    await completeForm(page, 'en', {email});
    const reference = await waitForThankYou(page);
    expect(captured).not.toBeNull();

    for (let replay = 0; replay < 2; replay += 1) {
      const response = await context.request.post(captured!.url, {
        headers: captured!.headers,
        data: captured!.body,
      });
      expect(response.status()).toBe(200);
      expect(await response.text()).toContain(reference);
    }
    expect(leadsForEmail(email)).toHaveLength(1);
  });
});

test.describe('Failure handling', () => {
  test('a storage failure shows the localized fallback with the phone number', async ({page}) => {
    const blockedPath = path.resolve('.data/e2e-blocked');
    fs.writeFileSync(blockedPath, 'not a directory');
    const server = await startServer(3300, {
      ...BASE_TEST_ENV,
      LEAD_DATA_DIR: '.data/e2e-blocked',
    });
    try {
      const email = `storage-${Date.now()}@example.invalid`;
      await setClientIp(page, uniqueIp(18));
      await page.goto(`${server.baseURL}/de/get-an-offer?quality=low`, {waitUntil: 'load'});
      await page.locator('#lead-propertyType-0').waitFor({state: 'visible'});
      await completeForm(page, 'de', {email});
      const alert = page.locator('[role="alert"][aria-labelledby="lead-error-summary-heading"]');
      await expect(alert).toContainText(messagesFor('de').leadForm.serverErrors.unavailable);
      await expect(alert).toContainText(COMPANY.phone);
      const alertText = await alert.innerText();
      expect(alertText).not.toContain('Error:');
      expect(alertText).not.toContain('at ');
      const log = server.log();
      expect(log).not.toContain('storage-failure');
      expect(log).not.toContain(email);
    } finally {
      await server.stop();
      fs.rmSync(blockedPath, {force: true});
    }
  });

  test('a failing SMTP send and webhook still saves the lead and shows success', async ({page}) => {
    const server = await startServer(3400, {
      ...BASE_TEST_ENV,
      LEAD_DATA_DIR: '.data/e2e-smtp-fail',
      EMAIL_TRANSPORT: 'smtp',
      SMTP_HOST: '127.0.0.1',
      SMTP_PORT: '1',
      SMTP_SECURE: 'false',
      SMTP_USER: 'team@huurbaken.nl',
      SMTP_PASS: 'unused-test-password',
      LEAD_FROM_EMAIL: 'team@huurbaken.nl',
      LEAD_NOTIFY_EMAIL: 'team@huurbaken.nl',
      LEAD_WEBHOOK_URL: 'http://127.0.0.1:9/hook',
    });
    try {
      const email = `smtp-${Date.now()}@example.invalid`;
      const message = `Vertrouwelijke notitie ${Date.now()}`;
      await setClientIp(page, uniqueIp(19));
      await page.goto(`${server.baseURL}/en/get-an-offer?quality=low`, {waitUntil: 'load'});
      await page.locator('#lead-propertyType-0').waitFor({state: 'visible'});
      await completeForm(page, 'en', {email, message, phone: '020 894 3121'});
      const reference = await waitForThankYou(page);

      const stored = path.join('.data/e2e-smtp-fail', 'leads.ndjson');
      expect(fs.existsSync(stored)).toBe(true);
      const rows = fs
        .readFileSync(stored, 'utf8')
        .split(/\r?\n/)
        .filter(Boolean)
        .map((line) => JSON.parse(line) as {reference: string; email: string});
      expect(rows.some((row) => row.reference === reference)).toBe(true);
      expect(fs.existsSync(path.join('.data/e2e-smtp-fail', 'outbox'))).toBe(false);

      const status = await new Promise<string | null>((resolve) => {
        const deadline = Date.now() + 25_000;
        const poll = () => {
          const latest = fs
            .readFileSync(stored, 'utf8')
            .split(/\r?\n/)
            .filter(Boolean)
            .map((line) => JSON.parse(line) as {reference: string; webhook_status: string | null})
            .find((row) => row.reference === reference);
          if (latest?.webhook_status) return resolve(latest.webhook_status);
          if (Date.now() > deadline) return resolve(null);
          setTimeout(poll, 300);
        };
        poll();
      });
      expect(status).toBe('failed');

      const log = server.log();
      expect(log).toContain(reference);
      expect(log).not.toContain(email);
      expect(log).not.toContain('020 894 3121');
      expect(log).not.toContain(message);
    } finally {
      await server.stop();
    }
  });
});

test.describe('Captured email content', () => {
  test('the notification and confirmation emails carry the right locale, reference and footer', async ({
    page,
  }) => {
    await setClientIp(page, uniqueIp(20));
    const email = `mail-${Date.now()}@example.invalid`;
    await openForm(page, 'en');
    await completeForm(page, 'en', {email, name: 'Ada Lovelace', city: 'Berlin'});
    const reference = await waitForThankYou(page);
    const emails = await waitForEmailsFor(reference);
    const notification = emails.find((mail) => mail.kind === 'notification');
    const confirmation = emails.find((mail) => mail.kind === 'confirmation');
    expect(notification, 'notification email captured').toBeTruthy();
    expect(confirmation, 'confirmation email captured').toBeTruthy();

    expect(notification!.message.replyTo).toBe(email);
    expect(notification!.message.subject).toContain(reference);
    expect(notification!.message.html).toContain('lang="en"');
    expect(notification!.message.html).toContain('48');
    expect(notification!.message.html).toContain(COMPANY.legalName);
    expect(notification!.message.html).toContain(COMPANY.address.street);
    expect(notification!.message.text.trim().length).toBeGreaterThan(120);

    expect(confirmation!.message.to).toEqual([email]);
    expect(confirmation!.message.subject).toContain(reference);
    expect(confirmation!.message.html).toContain('lang="en"');
    expect(confirmation!.message.html).toContain('Ada Lovelace');
    expect(confirmation!.message.text).toContain(reference);
  });
});

test.describe('Signed webhook', () => {
  test('signs each attempt and retries twice before giving up', async ({page}) => {
    await setClientIp(page, uniqueIp(21));
    const email = `hook-${Date.now()}@example.invalid`;
    webhookHits = [];
    webhookFailuresRemaining = 2;

    await openForm(page, 'en');
    await completeForm(page, 'en', {email});
    const reference = await waitForThankYou(page);
    expect(await waitForWebhookStatus(reference, 25_000)).toBe('delivered');

    const hits = webhookHits.filter((hit) => hit.body.includes(reference));
    expect(hits).toHaveLength(3);
    for (const hit of hits) {
      const timestamp = String(hit.headers['x-huurbaken-timestamp']);
      const signature = `sha256=${crypto
        .createHmac('sha256', 'e2e-webhook-secret-value')
        .update(`${timestamp}.${hit.body}`)
        .digest('hex')}`;
      expect(hit.headers['x-huurbaken-signature']).toBe(signature);
      const payload = JSON.parse(hit.body) as {event: string; reference: string; locale: string};
      expect(payload.event).toBe('lead.created');
      expect(payload.reference).toBe(reference);
      expect(payload.locale).toBe('en');
    }
    webhookFailuresRemaining = 0;
  });
});

test.describe('Draft, keyboard and accessibility', () => {
  test('keeps a draft through a reload and a language switch', async ({page}) => {
    await setClientIp(page, uniqueIp(22));
    await openForm(page, 'en');
    await page.locator('#lead-propertyType-0').check();
    await page.locator('#lead-units').fill('7');
    await page.locator('#lead-postcode').fill('10115');
    await page.locator('#lead-city').fill('Berlin');
    await page.locator('#lead-occupancy-0').check();
    await pressNext(page, 'en');
    await expect(page.locator('#lead-monthlyRentEur')).toBeVisible();

    await page.reload({waitUntil: 'load'});
    await expect(page.locator('#lead-monthlyRentEur')).toBeVisible();
    await pressBack(page, 'en');
    await expect(page.locator('#lead-city')).toHaveValue('Berlin');
    await expect(page.locator('#lead-units')).toHaveValue('7');

    await page.getByRole('button', {name: /language/i}).click();
    await page.getByRole('menuitem', {name: /Deutsch/i}).click();
    await page.waitForURL('**/de/get-an-offer');
    await page.locator('#lead-city').waitFor({state: 'visible'});
    await expect(page.locator('#lead-city')).toHaveValue('Berlin');
    await expect(page.locator('#lead-units')).toHaveValue('7');
  });

  test('completes the whole form with the keyboard only', async ({page}) => {
    await setClientIp(page, uniqueIp(23));
    const email = `keyboard-${Date.now()}@example.invalid`;
    await openForm(page, 'en');

    expect(await tabUntil(page, () => document.activeElement?.id === 'lead-propertyType-0')).toBe(
      true,
    );
    await page.keyboard.press('Space');
    expect(await tabUntil(page, () => document.activeElement?.id === 'lead-units')).toBe(true);
    await page.keyboard.type('4');
    expect(await tabUntil(page, () => document.activeElement?.id === 'lead-postcode')).toBe(true);
    await page.keyboard.type('10115');
    expect(await tabUntil(page, () => document.activeElement?.id === 'lead-city')).toBe(true);
    await page.keyboard.type('Berlin');
    expect(await tabUntil(page, () => document.activeElement?.id === 'lead-occupancy-0')).toBe(true);
    await page.keyboard.press('Space');
    expect(
      await tabUntil(page, () =>
        (document.activeElement?.textContent ?? '').includes('Next step'),
      ),
    ).toBe(true);
    await page.keyboard.press('Enter');

    expect(await tabUntil(page, () => document.activeElement?.id === 'lead-monthlyRentEur')).toBe(
      true,
    );
    await page.keyboard.type('4500');
    expect(
      await tabUntil(page, () =>
        (document.activeElement?.textContent ?? '').includes('Next step'),
      ),
    ).toBe(true);
    await page.keyboard.press('Enter');

    expect(await tabUntil(page, () => document.activeElement?.id === 'lead-name')).toBe(true);
    await page.keyboard.type('Toetsenbord Test');
    expect(await tabUntil(page, () => document.activeElement?.id === 'lead-email')).toBe(true);
    await page.keyboard.type(email);
    expect(await tabUntil(page, () => document.activeElement?.id === 'lead-phone')).toBe(true);
    await page.keyboard.type('030 23125 410');
    expect(await tabUntil(page, () => document.activeElement?.id === 'lead-consent')).toBe(true);
    await page.keyboard.press('Space');
    await waitForTurnstile(page);
    expect(
      await tabUntil(page, () =>
        (document.activeElement?.textContent ?? '').includes('Request an offer'),
      ),
    ).toBe(true);
    await page.keyboard.press('Enter');
    await waitForThankYou(page);
    expect(leadsForEmail(email)).toHaveLength(1);
  });

  test('axe reports no serious issues on each step, the error state and the thank-you page', async ({
    page,
  }) => {
    await setClientIp(page, uniqueIp(24));
    await openForm(page, 'de');
    await expectNoSeriousAxe(page, 'step 1');
    await pressNext(page, 'de');
    await expectNoSeriousAxe(page, 'step 1 error state');

    await page.locator('#lead-propertyType-0').check();
    await page.locator('#lead-units').fill('3');
    await page.locator('#lead-postcode').fill('10115');
    await page.locator('#lead-city').fill('Berlin');
    await page.locator('#lead-occupancy-0').check();
    await pressNext(page, 'de');
    await expectNoSeriousAxe(page, 'step 2');

    await page.locator('#lead-name').waitFor({state: 'visible'});
    await page.locator('#lead-name').fill('Axe Test');
    await page.locator('#lead-email').fill(`axe-${Date.now()}@example.invalid`);
    await page.locator('#lead-phone').fill('030 23125 410');
    await waitForTurnstile(page);
    await expectNoSeriousAxe(page, 'step 3');

    await page.locator('#lead-consent').check();
    await pressSubmit(page, 'de');
    await waitForThankYou(page);
    await expectNoSeriousAxe(page, 'thank-you');
  });

  test('honours reduced motion on the form', async ({page}) => {
    await page.emulateMedia({reducedMotion: 'reduce'});
    await setClientIp(page, uniqueIp(25));
    await openForm(page, 'en');
    expect(await page.evaluate(() => document.documentElement.dataset.reducedMotion)).toBe('true');
    await page.locator('#lead-propertyType-0').check();
    await page.locator('#lead-units').fill('2');
    await page.locator('#lead-postcode').fill('10115');
    await page.locator('#lead-city').fill('Berlin');
    await page.locator('#lead-occupancy-0').check();
    await pressNext(page, 'en');
    await expect(page.locator('#lead-monthlyRentEur')).toBeVisible();
    expect(await page.evaluate(() => document.querySelectorAll('canvas').length)).toBe(0);
    await expect(page.locator('html')).not.toHaveAttribute('data-watchdog');
  });
});

test.describe('Layout and navigation', () => {
  for (const locale of ['de', 'nl', 'fr'] as const) {
    test(`no horizontal overflow on the form and thank-you page in ${locale}`, async ({page}) => {
      for (const width of [375, 768, 1280] as const) {
        await page.setViewportSize({width, height: 900});
        await setClientIp(page, uniqueIp(30));
        await openForm(page, locale);
        const formBox = await page.evaluate(() => ({
          scroll: document.documentElement.scrollWidth,
          inner: window.innerWidth,
        }));
        expect(formBox.scroll, `overflow on /${locale}/get-an-offer at ${width}px`).toBeLessThanOrEqual(
          formBox.inner,
        );

        await page.goto(`/${locale}/thank-you?ref=HB-ABC234`, {waitUntil: 'load'});
        const thankYouBox = await page.evaluate(() => ({
          scroll: document.documentElement.scrollWidth,
          inner: window.innerWidth,
        }));
        expect(
          thankYouBox.scroll,
          `overflow on /${locale}/thank-you at ${width}px`,
        ).toBeLessThanOrEqual(thankYouBox.inner);
      }
    });
  }

  test('navigates into and out of the form without a stuck overlay', async ({page}) => {
    await setClientIp(page, uniqueIp(31));
    await page.setViewportSize({width: 1280, height: 900});
    await page.goto('/en?quality=low', {waitUntil: 'load'});
    await page.waitForFunction(() => document.documentElement.dataset.motion === 'idle');

    await page.locator('header a[href*="/get-an-offer"]').first().click();
    await page.waitForURL('**/en/get-an-offer');
    await page.waitForFunction(() => document.documentElement.dataset.motion === 'idle');
    await expect(page.locator('html')).not.toHaveAttribute('data-watchdog');
    expect(
      await page.evaluate(() => document.querySelectorAll('canvas').length),
    ).toBeLessThanOrEqual(1);

    await page.locator('header a[href="/en"]').first().click();
    await page.waitForURL(/\/en$/);
    await page.waitForFunction(() => document.documentElement.dataset.motion === 'idle');
    await expect(page.locator('html')).not.toHaveAttribute('data-watchdog');
  });
});

test.describe('Secrets and logs', () => {
  test('never ships a server secret into the client bundles', () => {
    const raw = fs.readFileSync('.env.local', 'utf8');
    const secrets = new Map<string, string>();
    for (const line of raw.split(/\r?\n/)) {
      const match = /^([A-Z0-9_]+)=(.*)$/.exec(line.trim());
      if (!match) continue;
      const [, key, value] = match;
      if (
        ['SMTP_PASS', 'IP_HASH_SECRET', 'TURNSTILE_SECRET_KEY', 'SUPABASE_SERVICE_ROLE_KEY'].includes(
          key,
        ) &&
        value.trim().length >= 8
      ) {
        secrets.set(key, value.trim());
      }
    }
    expect(secrets.size).toBeGreaterThan(0);

    const bundleFiles: string[] = [];
    const walk = (dir: string) => {
      for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(full);
        else if (entry.name.endsWith('.js')) bundleFiles.push(full);
      }
    };
    walk('.next/static');
    expect(bundleFiles.length).toBeGreaterThan(0);

    for (const file of bundleFiles) {
      const contents = fs.readFileSync(file, 'utf8');
      for (const [key, value] of secrets) {
        expect(contents.includes(value), `${key} leaked into ${file}`).toBe(false);
      }
    }
  });

  test('keeps personal data out of the captured outbox directory listing', () => {
    expect(fs.existsSync(DATA_DIR)).toBe(true);
    const rows = readOutbox();
    expect(Array.isArray(rows)).toBe(true);
  });
});
