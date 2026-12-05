import {spawn, type ChildProcess} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

import {expect, type Page} from '@playwright/test';

import type {Locale} from '../src/i18n/config';
import type {Messages} from '../src/i18n/messages';

export const DATA_DIR = path.resolve('.data/e2e');
export const LEADS_FILE = path.join(DATA_DIR, 'leads.ndjson');
export const OUTBOX_DIR = path.join(DATA_DIR, 'outbox');

export type LeadRow = {
  id: string;
  reference: string;
  created_at: string;
  locale: string;
  property_type: string;
  occupancy: string;
  units: number;
  city: string;
  postcode: string;
  monthly_rent_cents: number | null;
  timeframe: string | null;
  message: string | null;
  name: string;
  email: string;
  phone: string;
  contact_time: string | null;
  consent_version: string;
  consent_at: string;
  source: Record<string, unknown>;
  estimate: unknown;
  ip_hash: string;
  idempotency_key: string;
  notified_at: string | null;
  confirmation_sent_at: string | null;
  webhook_status: string | null;
};

export type CapturedEmail = {
  capturedAt: string;
  kind: 'notification' | 'confirmation';
  reference: string;
  envelope: {from: string; to: string[]};
  message: {from: string; to: string[]; replyTo?: string; subject: string; text: string; html: string};
};

export function resetDataDirectory() {
  fs.rmSync(DATA_DIR, {recursive: true, force: true});
  fs.mkdirSync(DATA_DIR, {recursive: true});
}

export function readLeads(): LeadRow[] {
  if (!fs.existsSync(LEADS_FILE)) return [];
  return fs
    .readFileSync(LEADS_FILE, 'utf8')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => JSON.parse(line) as LeadRow);
}

export function leadsForEmail(email: string): LeadRow[] {
  return readLeads().filter((row) => row.email === email.toLowerCase());
}

export function readOutbox(): CapturedEmail[] {
  if (!fs.existsSync(OUTBOX_DIR)) return [];
  return fs
    .readdirSync(OUTBOX_DIR)
    .filter((name) => name.endsWith('.json'))
    .map((name) => JSON.parse(fs.readFileSync(path.join(OUTBOX_DIR, name), 'utf8')) as CapturedEmail);
}

export async function waitForEmailsFor(reference: string, timeoutMs = 25_000): Promise<CapturedEmail[]> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const found = readOutbox().filter((mail) => mail.reference === reference);
    if (found.some((mail) => mail.kind === 'notification')) return found;
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  return readOutbox().filter((mail) => mail.reference === reference);
}

export async function waitForWebhookStatus(
  reference: string,
  timeoutMs = 20_000,
): Promise<string | null> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const row = readLeads().find((lead) => lead.reference === reference);
    if (row?.webhook_status) return row.webhook_status;
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  return readLeads().find((lead) => lead.reference === reference)?.webhook_status ?? null;
}

export function messagesFor(locale: Locale): Messages {
  return JSON.parse(
    fs.readFileSync(path.join('messages', `${locale}.json`), 'utf8'),
  ) as Messages;
}

const RUN_SUBNET = 10 + (Math.floor(Date.now() / 1000) % 200);

/** Reserved benchmarking range, unique per test run to keep rate-limit buckets clean. */
export function uniqueIp(offset: number): string {
  return `198.18.${RUN_SUBNET}.${offset}`;
}

export async function setClientIp(page: Page, ip: string) {
  await page.context().setExtraHTTPHeaders({'x-forwarded-for': ip});
}

export async function openForm(page: Page, locale: Locale) {
  await page.goto(`/${locale}/get-an-offer?quality=low`, {waitUntil: 'load'});
  await page.locator('#lead-propertyType-0').waitFor({state: 'visible'});
}

export async function waitForTurnstile(page: Page) {
  await expect(page.locator('#lead-turnstile')).toHaveAttribute('data-turnstile-ready', 'true', {
    timeout: 30_000,
  });
}

export async function pressNext(page: Page, locale: Locale) {
  await page.getByRole('button', {name: messagesFor(locale).leadForm.actions.next, exact: true}).click();
}

export async function pressBack(page: Page, locale: Locale) {
  await page.getByRole('button', {name: messagesFor(locale).leadForm.actions.back, exact: true}).click();
}

export async function pressSubmit(page: Page, locale: Locale) {
  await page.getByRole('button', {name: messagesFor(locale).leadForm.actions.submit, exact: true}).click();
}

export type LeadDraft = {
  units?: string;
  city?: string;
  postcode?: string;
  rent?: string;
  message?: string;
  name?: string;
  email?: string;
  phone?: string;
  consent?: boolean;
};

/** Fills all three steps and clicks submit, honouring the 3-second signed form-start token. */
export async function completeForm(
  page: Page,
  locale: Locale,
  draft: LeadDraft,
  options: {mountedAt?: number; submit?: boolean} = {},
) {
  const mountedAt = options.mountedAt ?? Date.now();
  const values = {
    units: draft.units ?? '4',
    city: draft.city ?? 'Amsterdam',
    postcode: draft.postcode ?? '1017eg',
    rent: draft.rent ?? '4500',
    message: draft.message ?? 'Ik wil graag een bod ontvangen.',
    name: draft.name ?? 'Sanne de Vries',
    email: draft.email ?? `lead-${Date.now()}@example.invalid`,
    phone: draft.phone ?? '020 894 3120',
    consent: draft.consent ?? true,
  };

  await page.locator('#lead-propertyType-0').check();
  await page.locator('#lead-units').fill(values.units);
  await page.locator('#lead-postcode').fill(values.postcode);
  await page.locator('#lead-city').fill(values.city);
  await page.locator('#lead-occupancy-0').check();
  await pressNext(page, locale);

  await page.locator('#lead-monthlyRentEur').waitFor({state: 'visible'});
  await page.locator('#lead-monthlyRentEur').fill(values.rent);
  await page.locator('#lead-message').fill(values.message);
  await pressNext(page, locale);

  await page.locator('#lead-name').waitFor({state: 'visible'});
  await page.locator('#lead-name').fill(values.name);
  await page.locator('#lead-email').fill(values.email);
  await page.locator('#lead-phone').fill(values.phone);
  if (values.consent) {
    await page.locator('#lead-consent').check();
  }
  await waitForTurnstile(page);

  const elapsed = Date.now() - mountedAt;
  if (elapsed < 3_300) {
    await page.waitForTimeout(3_300 - elapsed);
  }

  if (options.submit === false) return values;
  await pressSubmit(page, locale);
  return values;
}

export async function waitForThankYou(page: Page): Promise<string> {
  await page.waitForURL(/\/thank-you\?ref=HB-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{6}/, {
    timeout: 40_000,
  });
  const reference = new URL(page.url()).searchParams.get('ref') ?? '';
  expect(reference).toMatch(/^HB-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{6}$/);
  return reference;
}

export type SpawnedServer = {
  baseURL: string;
  log: () => string;
  stop: () => Promise<void>;
};

async function waitForHttp(url: string, timeoutMs = 90_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url, {redirect: 'manual'});
      if (res.status >= 200 && res.status < 400) return;
    } catch {
      // server not listening yet
    }
    await new Promise((resolve) => setTimeout(resolve, 300));
  }
  throw new Error(`Server did not become ready at ${url}`);
}

/** Starts a second production server from the existing build with per-process env overrides. */
export async function startServer(
  port: number,
  env: Record<string, string>,
): Promise<SpawnedServer> {
  const child: ChildProcess = spawn(
    process.execPath,
    ['node_modules/next/dist/bin/next', 'start', '-p', String(port), '-H', '127.0.0.1'],
    {
      cwd: process.cwd(),
      env: {...process.env, ...env},
      stdio: ['ignore', 'pipe', 'pipe'],
    },
  );

  let buffer = '';
  child.stdout?.on('data', (chunk: Buffer) => {
    buffer += chunk.toString();
  });
  child.stderr?.on('data', (chunk: Buffer) => {
    buffer += chunk.toString();
  });

  const baseURL = `http://127.0.0.1:${port}`;
  await waitForHttp(`${baseURL}/nl`);

  return {
    baseURL,
    log: () => buffer,
    stop: async () => {
      if (child.exitCode === null && !child.killed) {
        child.kill('SIGTERM');
      }
      await new Promise<void>((resolve) => {
        if (child.exitCode !== null) {
          resolve();
          return;
        }
        const timer = setTimeout(() => {
          child.kill('SIGKILL');
          resolve();
        }, 8_000);
        child.once('exit', () => {
          clearTimeout(timer);
          resolve();
        });
      });
    },
  };
}

export const BASE_TEST_ENV: Record<string, string> = {
  LEAD_STORAGE: 'file',
  LEAD_DATA_DIR: '.data/e2e',
  EMAIL_TRANSPORT: 'capture',
  SEND_CONFIRMATION_EMAIL: 'true',
  LEAD_FROM_EMAIL: 'hallo@huurbaken.nl',
  LEAD_NOTIFY_EMAIL: 'team@huurbaken.nl',
  IP_HASH_SECRET: 'e2e-test-ip-hash-secret-value-0123456789',
  NEXT_PUBLIC_TURNSTILE_SITE_KEY: '1x00000000000000000000AA',
  TURNSTILE_SECRET_KEY: '1x0000000000000000000000000000000AA',
  LEAD_WEBHOOK_URL: 'http://127.0.0.1:4100/hook',
  LEAD_WEBHOOK_SECRET: 'e2e-webhook-secret-value',
};
