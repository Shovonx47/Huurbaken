import 'server-only';

import crypto from 'node:crypto';
import {render, toPlainText} from '@react-email/render';
import {getFormatter, getTranslations} from 'next-intl/server';

import {COMPANY} from '@/content/company';
import {LeadConfirmationEmail} from '@/emails/LeadConfirmationEmail';
import {LeadNotificationEmail, type NotificationFieldRow} from '@/emails/LeadNotificationEmail';
import type {Locale} from '@/i18n/config';
import {getServerEnv, type ValidatedServerEnv} from '@/lib/env';
import {sendMail} from '@/lib/email/transport';
import {checkLeadRateLimit} from '@/lib/leads/rate-limit';
import {
  leadEstimateSchema,
  leadFormSchema,
  leadSourceSchema,
  normalizeLeadValues,
  type LeadEstimateData,
  type LeadFormValues,
  type LeadSourceData,
} from '@/lib/leads/schema';
import {
  generateCandidateReference,
  generateUniqueReference,
  hashClientIp,
  verifyFormStartToken,
} from '@/lib/leads/security';
import {createLeadRepository, type StoredLeadRecord} from '@/lib/leads/storage';
import {verifyTurnstileToken} from '@/lib/leads/turnstile';
import {dispatchLeadWebhook} from '@/lib/leads/webhook';

export type SubmitLeadRequest = {
  locale: Locale;
  values: LeadFormValues;
  honeypot: string;
  startToken: string;
  turnstileToken: string;
  idempotencyKey: string;
  clientIp: string;
  source?: LeadSourceData;
  estimate?: LeadEstimateData | null;
};

export type SubmitLeadResult =
  | {
      ok: true;
      reference: string;
      record?: StoredLeadRecord;
      env?: ValidatedServerEnv;
      deduplicated?: boolean;
      honeypotTriggered?: boolean;
    }
  | {
      ok: false;
      formError:
        | 'tooFast'
        | 'turnstileFailed'
        | 'rateLimited'
        | 'validationFailed'
        | 'unavailable';
      fieldErrors?: Record<string, string>;
    };

/**
 * Core lead processing pipeline executed on submission before returning to the client:
 * 1. Honeypot + 3s min fill-time
 * 2. Cloudflare Turnstile verification
 * 3. Per-IP-hash hourly rate limit
 * 4. Shared Zod schema validation
 * 5. Idempotency check
 * 6. Persistence (Supabase or local NDJSON fallback)
 */
export async function processLeadSubmission(input: SubmitLeadRequest): Promise<SubmitLeadResult> {
  const envResult = getServerEnv();
  if (!envResult.ok) {
    console.error(`Lead form unavailable due to server configuration: ${envResult.reason}`);
    return {ok: false, formError: 'unavailable'};
  }
  const env = envResult.env;

  // 1. Honeypot check: silent fake success, zero storage, zero notifications.
  if (input.honeypot.trim().length > 0) {
    return {
      ok: true,
      reference: generateCandidateReference(),
      honeypotTriggered: true,
    };
  }

  // Minimum fill time check (3s) via HMAC-signed mount timestamp.
  const issuedAt = verifyFormStartToken(input.startToken, env.ipHashSecret);
  if (issuedAt === null || Date.now() - issuedAt < COMPANY.minFormFillSeconds * 1000) {
    return {ok: false, formError: 'tooFast'};
  }

  // 2. Cloudflare Turnstile verification
  const turnstileOk = await verifyTurnstileToken({
    secret: env.turnstileSecretKey,
    token: input.turnstileToken,
    remoteIp: input.clientIp,
  });
  if (!turnstileOk) {
    return {ok: false, formError: 'turnstileFailed'};
  }

  // 3. Rate limit per hashed IP
  const ipHash = hashClientIp(input.clientIp, env.ipHashSecret);
  const rate = await checkLeadRateLimit(ipHash, env);
  if (!rate.allowed) {
    console.warn('Lead submission rate-limited');
    return {ok: false, formError: 'rateLimited'};
  }

  // 4. Shared server-side Zod validation
  const parsed = leadFormSchema.safeParse(input.values);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0];
      if (key !== undefined && !(String(key) in fieldErrors)) {
        fieldErrors[String(key)] = issue.message;
      }
    }
    return {ok: false, formError: 'validationFailed', fieldErrors};
  }

  const normalized = normalizeLeadValues(parsed.data);
  const parsedSource = leadSourceSchema.safeParse(input.source ?? {});
  const source: LeadSourceData = parsedSource.success ? parsedSource.data : {};
  const parsedEstimate = input.estimate ? leadEstimateSchema.safeParse(input.estimate) : null;
  const estimate: LeadEstimateData | null =
    parsedEstimate && parsedEstimate.success ? parsedEstimate.data : null;

  const idempotencyKey =
    input.idempotencyKey && /^[a-zA-Z0-9_-]{8,128}$/.test(input.idempotencyKey)
      ? input.idempotencyKey
      : crypto.randomUUID();

  try {
    const repo = createLeadRepository(env);

    // 5. Idempotency check
    const existing = await repo.findByIdempotencyKey(idempotencyKey);
    if (existing) {
      return {ok: true, reference: existing.reference, deduplicated: true};
    }

    // 6. Store lead
    const reference = await generateUniqueReference((ref) => repo.referenceExists(ref));
    const stored = await repo.insertLead({
      reference,
      locale: input.locale,
      property_type: normalized.propertyType,
      occupancy: normalized.occupancy,
      units: normalized.units,
      city: normalized.city,
      postcode: normalized.postcode,
      monthly_rent_cents: normalized.monthlyRentCents,
      timeframe: normalized.timeframe,
      message: normalized.message,
      name: normalized.name,
      email: normalized.email,
      phone: normalized.phone,
      contact_time: normalized.contactTime,
      consent_version: COMPANY.consentVersion,
      consent_at: new Date().toISOString(),
      source,
      estimate,
      ip_hash: ipHash,
      idempotency_key: idempotencyKey,
      notified_at: null,
      confirmation_sent_at: null,
      webhook_status: null,
    });

    console.info(`Lead stored (${stored.reference}, storage=${env.leadStorage})`);
    return {ok: true, reference: stored.reference, record: stored, env};
  } catch (err) {
    console.error(
      'Lead storage failed:',
      err instanceof Error ? err.message : 'Storage operation error',
    );
    return {ok: false, formError: 'unavailable'};
  }
}

/**
 * Step 7 post-response side effects scheduled via Next.js `after()`.
 * Failures here never fail the user submission; statuses are recorded cleanly without PII logs.
 */
export async function dispatchLeadNotifications(
  record: StoredLeadRecord,
  env: ValidatedServerEnv,
  locale: Locale,
): Promise<void> {
  const repo = createLeadRepository(env);
  const patch: Partial<
    Pick<StoredLeadRecord, 'notified_at' | 'confirmation_sent_at' | 'webhook_status'>
  > = {};

  try {
    const [tEmail, tForm, format] = await Promise.all([
      getTranslations({locale, namespace: 'emails'}),
      getTranslations({locale, namespace: 'leadForm'}),
      getFormatter({locale}),
    ]);

    const noneLabel = tEmail('none');
    const rentFormatted =
      record.monthly_rent_cents !== null
        ? format.number(record.monthly_rent_cents / 100, 'eurPrecise')
        : noneLabel;

    const estimateFormatted = record.estimate
      ? `${format.number(record.estimate.minEur, 'eur')} - ${format.number(record.estimate.maxEur, 'eur')}`
      : noneLabel;

    const rows: NotificationFieldRow[] = [
      {label: tEmail('fields.reference'), value: record.reference},
      {label: tEmail('fields.locale'), value: record.locale.toUpperCase()},
      {
        label: tEmail('fields.propertyType'),
        value: tForm(`fields.propertyType.options.${record.property_type}`),
      },
      {label: tEmail('fields.units'), value: String(record.units)},
      {label: tEmail('fields.city'), value: record.city},
      {label: tEmail('fields.postcode'), value: record.postcode},
      {
        label: tEmail('fields.occupancy'),
        value: tForm(`fields.occupancy.options.${record.occupancy}`),
      },
      {label: tEmail('fields.monthlyRent'), value: rentFormatted},
      {
        label: tEmail('fields.timeframe'),
        value: record.timeframe
          ? tForm(`fields.timeframe.options.${record.timeframe}`)
          : noneLabel,
      },
      {label: tEmail('fields.message'), value: record.message ?? noneLabel},
      {label: tEmail('fields.name'), value: record.name},
      {label: tEmail('fields.email'), value: record.email},
      {label: tEmail('fields.phone'), value: record.phone},
      {
        label: tEmail('fields.contactTime'),
        value: record.contact_time
          ? tForm(`fields.contactTime.options.${record.contact_time}`)
          : noneLabel,
      },
      {label: tEmail('fields.consentVersion'), value: record.consent_version},
      {label: tEmail('fields.estimate'), value: estimateFormatted},
    ];

    const footerLegal = tEmail('footerLegal', {
      legalName: COMPANY.legalName,
      street: COMPANY.address.street,
      postalCode: COMPANY.address.postalCode,
      city: COMPANY.address.city,
    });

    // (a) Internal team notification
    try {
      const html = await render(
        LeadNotificationEmail({
          lang: locale,
          preview: tEmail('notification.preview', {
            reference: record.reference,
            city: record.city,
          }),
          eyebrow: tEmail('notification.eyebrow'),
          heading: tEmail('notification.heading', {reference: record.reference}),
          intro: tEmail('notification.intro', {
            name: COMPANY.brandName,
            hours: COMPANY.offerHours,
          }),
          rows,
          footerLegal,
        }),
      );
      await sendMail(
        {
          to: env.leadNotifyEmail,
          replyTo: record.email,
          subject: tEmail('notification.subject', {
            name: COMPANY.brandName,
            reference: record.reference,
            city: record.city,
          }),
          html,
          text: toPlainText(html),
          reference: record.reference,
          kind: 'notification',
        },
        env,
      );
      patch.notified_at = new Date().toISOString();
    } catch (err) {
      console.error(
        `Team notification email failed for ${record.reference}:`,
        err instanceof Error ? err.name : 'MailError',
      );
    }

    // (b) Optional confirmation email in the lead's locale
    if (env.sendConfirmationEmail) {
      try {
        const html = await render(
          LeadConfirmationEmail({
            lang: locale,
            preview: tEmail('confirmation.preview', {
              reference: record.reference,
              hours: COMPANY.offerHours,
            }),
            eyebrow: tEmail('confirmation.eyebrow'),
            heading: tEmail('confirmation.heading', {name: COMPANY.brandName}),
            greeting: tEmail('confirmation.greeting', {name: record.name}),
            body: tEmail('confirmation.body', {
              name: COMPANY.brandName,
              hours: COMPANY.offerHours,
            }),
            referenceLabel: tEmail('confirmation.referenceLabel'),
            reference: record.reference,
            nextStepsTitle: tEmail('confirmation.nextStepsTitle'),
            step1: tEmail('confirmation.step1'),
            step2: tEmail('confirmation.step2', {hours: COMPANY.offerHours}),
            step3: tEmail('confirmation.step3', {
              min: COMPANY.closingWeeks.min,
              max: COMPANY.closingWeeks.max,
            }),
            closing: tEmail('confirmation.closing', {hours: COMPANY.offerHours}),
            signature: tEmail('confirmation.signature', {name: COMPANY.brandName}),
            phoneLabel: tEmail('confirmation.phoneLabel'),
            phone: COMPANY.phone,
            footerLegal,
          }),
        );
        await sendMail(
          {
            to: record.email,
            subject: tEmail('confirmation.subject', {
              name: COMPANY.brandName,
              reference: record.reference,
            }),
            html,
            text: toPlainText(html),
            reference: record.reference,
            kind: 'confirmation',
          },
          env,
        );
        patch.confirmation_sent_at = new Date().toISOString();
      } catch (err) {
        console.error(
          `Confirmation email failed for ${record.reference}:`,
          err instanceof Error ? err.name : 'MailError',
        );
      }
    }
  } catch (err) {
    console.error(
      `Email template rendering failed for ${record.reference}:`,
      err instanceof Error ? err.name : 'RenderError',
    );
  }

  // (c) Optional webhook
  try {
    const webhookRes = await dispatchLeadWebhook(record, env);
    patch.webhook_status = webhookRes.status;
  } catch {
    patch.webhook_status = 'failed';
  }

  if (Object.keys(patch).length > 0) {
    await repo.updateStatuses(record.reference, patch);
  }
}
