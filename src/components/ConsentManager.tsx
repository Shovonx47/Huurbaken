'use client';

import {GoogleTagManager} from '@next/third-parties/google';
import {useTranslations} from 'next-intl';
import {useCallback, useEffect, useState} from 'react';

import {buttonVariants} from '@/components/Button';
import {
  CONSENT_OPEN_EVENT,
  CONSENT_STORAGE_KEY,
  readStoredConsent,
  type ConsentStatus,
} from '@/lib/analytics';
import {clientEnv} from '@/lib/env-client';
import {cn} from '@/lib/utils';

type GtagFn = (...args: unknown[]) => void;

function pushConsentState(mode: 'default' | 'update', granted: boolean) {
  if (typeof window === 'undefined') return;
  const win = window as Window & {dataLayer?: unknown[]; gtag?: GtagFn};
  win.dataLayer = win.dataLayer ?? [];
  const state = granted ? 'granted' : 'denied';
  const payload = {
    ad_storage: state,
    ad_user_data: state,
    ad_personalization: state,
    analytics_storage: state,
  };
  if (typeof win.gtag === 'function') {
    win.gtag('consent', mode, payload);
  } else {
    win.dataLayer.push(['consent', mode, payload]);
  }
}

/**
 * Renders zero DOM and zero third-party scripts unless `NEXT_PUBLIC_GTM_ID` is set.
 * Enforces Consent Mode v2 denied defaults, equal-prominence choices, and footer reopening.
 */
export function ConsentManager() {
  const gtmId = clientEnv.NEXT_PUBLIC_GTM_ID;
  const t = useTranslations('common.consentBanner');
  const [status, setStatus] = useState<ConsentStatus>('undecided');
  const [bannerOpen, setBannerOpen] = useState(false);

  useEffect(() => {
    if (!gtmId) return;
    pushConsentState('default', false);
    const stored = readStoredConsent();
    queueMicrotask(() => {
      setStatus(stored);
      if (stored === 'granted') {
        pushConsentState('update', true);
      } else if (stored === 'undecided') {
        setBannerOpen(true);
      }
    });

    const handleReopen = () => setBannerOpen(true);
    window.addEventListener(CONSENT_OPEN_EVENT, handleReopen);
    return () => {
      window.removeEventListener(CONSENT_OPEN_EVENT, handleReopen);
    };
  }, [gtmId]);

  const applyChoice = useCallback((next: 'granted' | 'denied') => {
    try {
      window.localStorage.setItem(CONSENT_STORAGE_KEY, next);
    } catch {
      // Ignore storage access errors
    }
    pushConsentState('update', next === 'granted');
    setStatus(next);
    setBannerOpen(false);
  }, []);

  if (!gtmId) {
    return null;
  }

  return (
    <>
      {status === 'granted' ? <GoogleTagManager gtmId={gtmId} /> : null}
      {bannerOpen ? (
        <aside
          aria-label={t('title')}
          className="fixed right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] left-4 z-50 mx-auto max-h-[calc(100dvh-2rem)] max-w-2xl overflow-y-auto overscroll-contain rounded-sm border border-stone bg-paper-2 p-4 text-ink shadow-sm sm:right-6 sm:bottom-6 sm:left-auto sm:p-5"
        >
          <p className="font-display text-heading font-normal text-ink">{t('title')}</p>
          <p className="mt-2 text-small text-ink-2">{t('body')}</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => applyChoice('granted')}
              className={cn(buttonVariants({variant: 'primary', size: 'sm'}), 'min-h-[44px]')}
            >
              {t('accept')}
            </button>
            <button
              type="button"
              onClick={() => applyChoice('denied')}
              className={cn(
                buttonVariants({variant: 'secondary', size: 'sm'}),
                'min-h-[44px] border-ink/40 bg-paper text-ink',
              )}
            >
              {t('reject')}
            </button>
          </div>
        </aside>
      ) : null}
    </>
  );
}

/** Footer reopen link displayed strictly when `NEXT_PUBLIC_GTM_ID` is enabled. */
export function ConsentReopenButton({className}: {className?: string}) {
  const t = useTranslations('common');
  if (!clientEnv.NEXT_PUBLIC_GTM_ID) {
    return null;
  }

  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event(CONSENT_OPEN_EVENT))}
      className={cn('min-h-[44px] text-left', className)}
    >
      {t('privacySettings')}
    </button>
  );
}
