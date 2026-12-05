'use server';

import {headers} from 'next/headers';
import {after} from 'next/server';
import {hasLocale} from 'next-intl';

import {LOCALES, type Locale} from '@/i18n/config';
import {getServerEnv} from '@/lib/env';
import {dispatchLeadNotifications, processLeadSubmission} from '@/lib/leads/process-lead';
import type {LeadEstimateData, LeadFormValues, LeadSourceData} from '@/lib/leads/schema';
import {extractClientIp, signFormStartToken} from '@/lib/leads/security';

export async function issueLeadFormSessionAction(): Promise<
  {ok: true; startToken: string} | {ok: false}
> {
  const envResult = getServerEnv();
  if (!envResult.ok) {
    return {ok: false};
  }
  return {
    ok: true,
    startToken: signFormStartToken(Date.now(), envResult.env.ipHashSecret),
  };
}

export type SubmitLeadActionInput = {
  locale: string;
  values: LeadFormValues;
  honeypot: string;
  startToken: string;
  turnstileToken: string;
  idempotencyKey: string;
  source?: LeadSourceData;
  estimate?: LeadEstimateData | null;
};

export type SubmitLeadActionResponse =
  | {ok: true; reference: string}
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
 * Thin Server Action entry point wiring headers, lead pipeline processing, and
 * Next.js `after()` background email/webhook notifications.
 */
export async function submitLeadAction(
  payload: SubmitLeadActionInput,
): Promise<SubmitLeadActionResponse> {
  const locale: Locale = hasLocale(LOCALES, payload.locale) ? payload.locale : 'nl';
  const requestHeaders = await headers();
  const clientIp = extractClientIp(requestHeaders);

  const result = await processLeadSubmission({
    locale,
    values: payload.values,
    honeypot: payload.honeypot,
    startToken: payload.startToken,
    turnstileToken: payload.turnstileToken,
    idempotencyKey: payload.idempotencyKey,
    clientIp,
    source: payload.source,
    estimate: payload.estimate,
  });

  if (!result.ok) {
    return result;
  }

  if (!result.deduplicated && !result.honeypotTriggered && result.record && result.env) {
    const {record, env} = result;
    after(async () => {
      await dispatchLeadNotifications(record, env, locale);
    });
  }

  return {ok: true, reference: result.reference};
}
