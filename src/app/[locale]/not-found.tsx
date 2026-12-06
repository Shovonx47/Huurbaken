import type {Metadata} from 'next';
import {getTranslations} from 'next-intl/server';

import {ButtonLink} from '@/components/Button';
import {Container} from '@/components/Container';
import {Eyebrow} from '@/components/Eyebrow';
import {Heading} from '@/components/Heading';
import {Section} from '@/components/Section';
import {COMPANY} from '@/content/company';
import {ROUTES} from '@/i18n/config';

export const metadata: Metadata = {
  title: '404',
  robots: {index: false, follow: false},
};

export default async function LocaleNotFound() {
  // not-found receives no params; next-intl resolves the request locale.
  const t = await getTranslations('notFound');
  const tCommon = await getTranslations('common');

  return (
    <Section pad="lg">
      <Container>
        <div className="max-w-[58ch]">
          <Eyebrow>{tCommon('brand', {name: COMPANY.name})}</Eyebrow>
          <p aria-hidden className="mt-6 font-mono text-eyebrow tracking-wide text-muted">
            {404}
          </p>
          <Heading as="h1" size="title" className="mt-3">
            {t('title')}
          </Heading>
          <p className="mt-5 text-lead text-ink-2">{t('body')}</p>
          <div className="mt-8 flex flex-col items-stretch gap-4 sm:flex-row sm:flex-wrap sm:items-center">
            <ButtonLink href={ROUTES.home} className="w-full justify-center sm:w-auto">
              {t('home')}
            </ButtonLink>
            <ButtonLink href={ROUTES.getAnOffer} variant="secondary" className="w-full justify-center sm:w-auto">
              {tCommon('ctaOffer')}
            </ButtonLink>
          </div>
        </div>
      </Container>
    </Section>
  );
}
