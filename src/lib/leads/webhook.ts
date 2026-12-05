import 'server-only';

import crypto from 'node:crypto';

import type {ValidatedServerEnv} from '@/lib/env';
import type {StoredLeadRecord} from '@/lib/leads/storage';

const RETRY_DELAYS_MS = [250, 750] as const;

export type LeadWebhookPayload = {
  event: 'lead.created';
  reference: string;
  createdAt: string;
  locale: string;
  propertyType: StoredLeadRecord['property_type'];
  occupancy: StoredLeadRecord['occupancy'];
  units: number;
  city: string;
  postcode: string;
  monthlyRentCents: number | null;
  timeframe: StoredLeadRecord['timeframe'];
  message: string | null;
  name: string;
  email: string;
  phone: string;
  contactTime: StoredLeadRecord['contact_time'];
  consentVersion: string;
  consentAt: string;
  source: StoredLeadRecord['source'];
  estimate: StoredLeadRecord['estimate'];
};

function signWebhookBody(timestamp: string, body: string, secret: string): string {
  return crypto.createHmac('sha256', secret).update(`${timestamp}.${body}`).digest('hex');
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Dispatches signed lead JSON to optional LEAD_WEBHOOK_URL with up to 2 retries.
 * Never logs PII; logs only reference and status outcome.
 */
export async function dispatchLeadWebhook(
  lead: StoredLeadRecord,
  env: ValidatedServerEnv,
): Promise<{status: 'skipped' | 'delivered' | 'failed'; attempts: number}> {
  if (!env.leadWebhookUrl) {
    return {status: 'skipped', attempts: 0};
  }

  const payload: LeadWebhookPayload = {
    event: 'lead.created',
    reference: lead.reference,
    createdAt: lead.created_at,
    locale: lead.locale,
    propertyType: lead.property_type,
    occupancy: lead.occupancy,
    units: lead.units,
    city: lead.city,
    postcode: lead.postcode,
    monthlyRentCents: lead.monthly_rent_cents,
    timeframe: lead.timeframe,
    message: lead.message,
    name: lead.name,
    email: lead.email,
    phone: lead.phone,
    contactTime: lead.contact_time,
    consentVersion: lead.consent_version,
    consentAt: lead.consent_at,
    source: lead.source,
    estimate: lead.estimate,
  };

  const body = JSON.stringify(payload);
  const maxAttempts = RETRY_DELAYS_MS.length + 1;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    const timestamp = String(Math.floor(Date.now() / 1000));
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'X-Huurbaken-Timestamp': timestamp,
    };

    if (env.leadWebhookSecret) {
      headers['X-Huurbaken-Signature'] = `sha256=${signWebhookBody(
        timestamp,
        body,
        env.leadWebhookSecret,
      )}`;
    }

    try {
      const res = await fetch(env.leadWebhookUrl, {
        method: 'POST',
        headers,
        body,
        signal: AbortSignal.timeout(5000),
      });

      if (res.ok) {
        console.info(`Lead webhook delivered (${lead.reference}, attempt ${attempt})`);
        return {status: 'delivered', attempts: attempt};
      }
      console.warn(
        `Lead webhook HTTP ${res.status} (${lead.reference}, attempt ${attempt}/${maxAttempts})`,
      );
    } catch {
      console.warn(
        `Lead webhook network failure (${lead.reference}, attempt ${attempt}/${maxAttempts})`,
      );
    }

    if (attempt <= RETRY_DELAYS_MS.length) {
      await sleep(RETRY_DELAYS_MS[attempt - 1]);
    }
  }

  console.error(`Lead webhook failed after ${maxAttempts} attempts (${lead.reference})`);
  return {status: 'failed', attempts: maxAttempts};
}
