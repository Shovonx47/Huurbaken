'use client';

import {clientEnv} from '@/lib/env-client';

export type ConsentStatus = 'undecided' | 'granted' | 'denied';

export const CONSENT_STORAGE_KEY = 'huurbaken-consent';
export const CONSENT_OPEN_EVENT = 'huurbaken:open-consent';

type AnalyticsEvent =
  | {event: 'form_start'; locale: string}
  | {event: 'form_step_complete'; step: number; locale: string}
  | {event: 'lead_submit'; reference: string; locale: string}
  | {event: 'phone_click'; placement: string}
  | {event: 'whatsapp_click'; placement: string};

export function readStoredConsent(): ConsentStatus {
  if (typeof window === 'undefined') return 'undecided';
  try {
    const val = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    if (val === 'granted' || val === 'denied') return val;
  } catch {
    // Ignore storage access errors
  }
  return 'undecided';
}

export function trackEvent(payload: AnalyticsEvent) {
  if (typeof window === 'undefined' || !clientEnv.NEXT_PUBLIC_GTM_ID) {
    return;
  }
  if (readStoredConsent() !== 'granted') {
    return;
  }

  const win = window as Window & {dataLayer?: Record<string, unknown>[]};
  win.dataLayer = win.dataLayer ?? [];
  win.dataLayer.push(payload);
}
