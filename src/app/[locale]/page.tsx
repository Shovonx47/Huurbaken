import type {Metadata} from 'next';
import {notFound} from 'next/navigation';
import {hasLocale} from 'next-intl';
import {getTranslations} from 'next-intl/server';

import {ButtonLink} from '@/components/Button';
import {Container} from '@/components/Container';
import {Eyebrow} from '@/components/Eyebrow';
import {Heading} from '@/components/Heading';
import {Logo} from '@/components/Logo';
import {Section} from '@/components/Section';
import {ROUTES} from '@/i18n/config';
import {buildMetadata} from '@/i18n/metadata';
import {routing} from '@/i18n/routing';

type HomePageProps = {
  params: Promise<{locale: string}>;
};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({locale}));
}

export async function generateMetadata({params}: HomePageProps): Promise<Metadata> {
  const {locale} = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  const t = await getTranslations({locale, namespace: 'home'});
  const tMeta = await getTranslations({locale, namespace: 'common.meta'});

  return buildMetadata({
    locale,
    path: ROUTES.home,
    title: tMeta('defaultTitle'),
    description: t('lead'),
  });
}

export default async function HomePage({params}: HomePageProps) {
  const {locale} = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  const t = await getTranslations({locale, namespace: 'home'});
  const tCommon = await getTranslations({locale, namespace: 'common'});

  const facts = [
    {label: t('facts.valuation.label'), value: t('facts.valuation.value')},
    {label: t('facts.closing.label'), value: t('facts.closing.value')},
    {label: t('facts.cost.label'), value: t('facts.cost.value')},
  ];

  return (
    <Section pad="lg">
      <Container>
        <Eyebrow>{t('eyebrow')}</Eyebrow>
        <Heading as="h1" size="display" className="mt-6 max-w-[22ch]">
          {t('headline')}
        </Heading>

        <div className="mt-12 grid grid-cols-12 gap-y-10 lg:mt-16 lg:gap-x-8">
          <div className="col-span-12 lg:col-span-7">
            <p className="max-w-[46ch] text-lead text-ink-2">{t('lead')}</p>
            <div className="mt-10 flex flex-wrap items-center gap-3">
              <ButtonLink href={ROUTES.getAnOffer} size="lg">
                {tCommon('ctaOffer')}
              </ButtonLink>
              <ButtonLink href={ROUTES.howItWorks} variant="secondary" size="lg">
                {t('secondaryCta')}
              </ButtonLink>
            </div>
          </div>

          <div className="col-span-12 lg:col-span-5">
            <div className="flex h-full min-h-56 items-center justify-center rounded-sm border border-stone bg-ink p-10">
              <Logo variant="dark" symbolOnly label="" className="h-32 w-32" />
            </div>
          </div>
        </div>

        <dl className="mt-16 grid gap-8 border-t border-stone pt-8 sm:grid-cols-3">
          {facts.map((fact) => (
            <div key={fact.label}>
              <dt className="text-eyebrow text-muted uppercase">{fact.label}</dt>
              <dd className="mt-2 text-small text-ink-2">{fact.value}</dd>
            </div>
          ))}
        </dl>

        <p className="mt-12 text-small text-muted">{t('placeholderNote')}</p>
      </Container>
    </Section>
  );
}
