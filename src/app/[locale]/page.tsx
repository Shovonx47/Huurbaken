import type {Metadata} from 'next';
import Image from 'next/image';
import {notFound} from 'next/navigation';
import {hasLocale} from 'next-intl';
import {getTranslations} from 'next-intl/server';

import {ButtonLink} from '@/components/Button';
import {Container} from '@/components/Container';
import {Eyebrow} from '@/components/Eyebrow';
import {Heading} from '@/components/Heading';
import {Section} from '@/components/Section';
import {COMPANY} from '@/content/company';
import {ROUTES} from '@/i18n/config';
import {buildMetadata} from '@/i18n/metadata';
import {routing} from '@/i18n/routing';

import heroPhoto from '../../../public/images/berlin-altbau-facade.jpg';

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
    title: tMeta('defaultTitle', {name: COMPANY.name}),
    description: t('lead', {name: COMPANY.name}),
  });
}

export default async function HomePage({params}: HomePageProps) {
  const {locale} = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  const [t, tCommon, tImages] = await Promise.all([
    getTranslations({locale, namespace: 'home'}),
    getTranslations({locale, namespace: 'common'}),
    getTranslations({locale, namespace: 'images'}),
  ]);

  const facts = [
    {
      label: t('facts.valuation.label'),
      value: t('facts.valuation.value', {hours: COMPANY.offerHours}),
    },
    {
      label: t('facts.closing.label'),
      value: t('facts.closing.value', {
        min: COMPANY.closingWeeks.min,
        max: COMPANY.closingWeeks.max,
      }),
    },
    {
      label: t('facts.cost.label'),
      value: t('facts.cost.value', {commission: COMPANY.commission}),
    },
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
            <p className="max-w-[46ch] text-lead text-ink-2">{t('lead', {name: COMPANY.name})}</p>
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
            <div className="relative aspect-[3/2] overflow-hidden rounded-sm border border-stone bg-paper-2">
              <Image
                src={heroPhoto}
                alt={tImages('berlinAltbauFacade')}
                fill
                preload
                placeholder="blur"
                sizes="(max-width: 1023px) 92vw, 480px"
                className="object-cover"
              />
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
      </Container>
    </Section>
  );
}
