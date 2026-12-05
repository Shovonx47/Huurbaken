'use client';

import {useEffect, useSyncExternalStore} from 'react';

import {COMPANY} from '@/content/company';
import {DEFAULT_LOCALE, LOCALES, type Locale} from '@/i18n/config';
// The message bundles are imported directly because the root error boundary
// renders outside NextIntlClientProvider. Only this rare chunk carries them.
import de from '../../messages/de.json';
import en from '../../messages/en.json';
import es from '../../messages/es.json';
import fr from '../../messages/fr.json';
import it from '../../messages/it.json';
import nl from '../../messages/nl.json';

import './globals.css';

const MESSAGES: Record<Locale, typeof en> = {nl, en, de, fr, it, es};

function detectLocale(): Locale {
  if (typeof document === 'undefined') return DEFAULT_LOCALE;

  const cookieMatch = /(?:^|;\s*)NEXT_LOCALE=([a-z]{2})/.exec(document.cookie);
  const candidate = cookieMatch?.[1] ?? document.documentElement.lang.slice(0, 2);

  return (LOCALES as readonly string[]).includes(candidate)
    ? (candidate as Locale)
    : DEFAULT_LOCALE;
}

type GlobalErrorProps = {
  error: Error & {digest?: string};
  reset: () => void;
};

const subscribeToNothing = () => () => {};
function serverLocale(): Locale {
  return DEFAULT_LOCALE;
}

export default function GlobalError({error, reset}: GlobalErrorProps) {
  // The root boundary renders outside every provider, so the locale is read
  // from the cookie or <html lang> after hydration. useSyncExternalStore keeps
  // the server and hydration render identical instead of setting state in an
  // effect.
  const locale = useSyncExternalStore<Locale>(
    subscribeToNothing,
    detectLocale,
    serverLocale,
  );

  useEffect(() => {
    console.error(`Root error (digest: ${error.digest ?? 'none'})`);
  }, [error.digest]);

  const messages = MESSAGES[locale];
  const t = messages.errors;

  return (
    <html lang={locale} suppressHydrationWarning>
      <body className="bg-paper text-ink antialiased">
        <main className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col justify-center px-[clamp(1.25rem,4vw,4rem)] py-16">
          <p className="text-eyebrow tracking-[0.16em] text-muted uppercase">{COMPANY.brandName}</p>
          <h1 className="mt-6 font-display text-[clamp(1.875rem,6vw,3.45rem)] leading-[1.08] font-normal text-balance">
            {t.title}
          </h1>
          <p className="mt-5 max-w-[52ch] text-[clamp(1.0625rem,2vw,1.375rem)] leading-relaxed text-ink-2">
            {t.body.replace('{phone}', COMPANY.phone)}
          </p>
          <div className="mt-10 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={reset}
              className="inline-flex min-h-[44px] items-center rounded-sm bg-ink px-5 py-3 text-small font-medium text-paper"
            >
              {t.retry}
            </button>
            <a
              href="/"
              className="inline-flex min-h-[44px] items-center rounded-sm border border-stone px-5 py-3 text-small font-medium text-ink underline-offset-4 hover:border-ink hover:underline"
            >
              {t.home}
            </a>
          </div>
          <p className="mt-8 text-body">
            <a
              href={`tel:${COMPANY.phone.replace(/\s+/g, '')}`}
              className="inline-flex min-h-[44px] items-center font-medium text-ink underline decoration-stone underline-offset-4 hover:decoration-ink"
            >
              {COMPANY.phone}
            </a>
          </p>
        </main>
      </body>
    </html>
  );
}
