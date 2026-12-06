'use client';

import {useEffect} from 'react';
import {useTranslations} from 'next-intl';

import {Button, ButtonLink} from '@/components/Button';
import {Container} from '@/components/Container';
import {COMPANY} from '@/content/company';
import {ROUTES} from '@/i18n/config';

type ErrorPageProps = {
  error: Error & {digest?: string};
  reset: () => void;
};

/**
 * Route-level error boundary. It stays inside the locale layout, so the header,
 * footer, language and translations remain available. Only the digest is
 * logged; no message or stack trace is shown to the visitor.
 */
export default function LocaleError({error, reset}: ErrorPageProps) {
  const t = useTranslations('errors');
  const tCommon = useTranslations('common');

  useEffect(() => {
    console.error(`Route error (digest: ${error.digest ?? 'none'})`);
  }, [error.digest]);

  return (
    <Container className="py-[var(--spacing-section)]">
      <div className="max-w-[58ch]">
        <p className="text-eyebrow tracking-[0.16em] text-muted uppercase">
          {tCommon('brand', {name: COMPANY.name})}
        </p>
        <h1 className="mt-6 font-display text-title leading-tight font-normal text-balance">
          {t('title')}
        </h1>
        <p className="mt-5 text-lead text-ink-2">{t('body', {phone: COMPANY.phone})}</p>
        <div className="mt-8 flex flex-col items-stretch gap-4 sm:flex-row sm:flex-wrap sm:items-center">
          <Button type="button" onClick={reset} className="w-full justify-center sm:w-auto">
            {t('retry')}
          </Button>
          <ButtonLink href={ROUTES.home} variant="secondary" className="w-full justify-center sm:w-auto">
            {t('home')}
          </ButtonLink>
        </div>
        <p className="mt-8 text-body">
          <a
            href={`tel:${COMPANY.phone.replace(/\s+/g, '')}`}
            className="inline-flex min-h-[44px] items-center font-medium text-ink underline decoration-stone underline-offset-4 hover:decoration-ink"
          >
            {COMPANY.phone}
          </a>
        </p>
      </div>
    </Container>
  );
}
