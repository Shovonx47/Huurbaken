import type {Metadata} from 'next';
import {notFound} from 'next/navigation';
import {hasLocale} from 'next-intl';
import {getTranslations} from 'next-intl/server';

import {BlockReveal} from '@/components/BlockReveal';
import {ComparisonTable} from '@/components/ComparisonTable';
import {Container} from '@/components/Container';
import {CtaBand} from '@/components/CtaBand';
import {Eyebrow} from '@/components/Eyebrow';
import {Heading} from '@/components/Heading';
import {PageBreadcrumbs} from '@/components/PageBreadcrumbs';
import {ParallaxPhoto} from '@/components/ParallaxPhoto';
import {Section} from '@/components/Section';
import {COMPANY} from '@/content/company';
import {ROUTES} from '@/i18n/config';
import {buildMetadata} from '@/i18n/metadata';
import {routing} from '@/i18n/routing';
import {buildComparisonData} from '@/lib/comparison';
import {SITE_IMAGES} from '@/lib/images';
import {RICH_TEXT} from '@/lib/rich';

type PageProps = {
  params: Promise<{locale: string}>;
};

export async function generateMetadata({params}: PageProps): Promise<Metadata> {
  const {locale} = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  const t = await getTranslations({locale, namespace: 'whyHuurbaken'});

  return buildMetadata({
    locale,
    path: ROUTES.whyHuurbaken,
    title: t('meta.title'),
    description: t('meta.description', {
      name: COMPANY.name,
      commission: COMPANY.commission / 100,
    }),
  });
}

export default async function WhyHuurbakenPage({params}: PageProps) {
  const {locale} = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  const [t, tTable, tCommon, tImages] = await Promise.all([
    getTranslations({locale, namespace: 'whyHuurbaken'}),
    getTranslations({locale, namespace: 'home.comparison.table'}),
    getTranslations({locale, namespace: 'common'}),
    getTranslations({locale, namespace: 'images'}),
  ]);

  const principles = [
    {
      number: t('principles.p1.number'),
      title: t('principles.p1.title'),
      body: t('principles.p1.body'),
    },
    {
      number: t('principles.p2.number'),
      title: t('principles.p2.title'),
      body: t('principles.p2.body'),
    },
    {
      number: t('principles.p3.number'),
      title: t('principles.p3.title'),
      body: t('principles.p3.body', {
        name: COMPANY.name,
        section: COMPANY.statutorySection,
      }),
    },
    {
      number: t('principles.p4.number'),
      title: t('principles.p4.title'),
      body: t('principles.p4.body', {
        commission: COMPANY.commission / 100,
        name: COMPANY.name,
      }),
    },
  ];

  const comparisonData = buildComparisonData(tTable);

  const assetTypes = [
    {title: t('whatWeBuy.items.t1.title'), body: t('whatWeBuy.items.t1.body')},
    {title: t('whatWeBuy.items.t2.title'), body: t('whatWeBuy.items.t2.body')},
    {title: t('whatWeBuy.items.t3.title'), body: t('whatWeBuy.items.t3.body')},
    {title: t('whatWeBuy.items.t4.title'), body: t('whatWeBuy.items.t4.body')},
  ];

  return (
    <>
      <Section pad="inner">
        <Container>
          <PageBreadcrumbs
            locale={locale}
            currentLabel={t('meta.title')}
            currentPath={ROUTES.whyHuurbaken}
          />

          <Eyebrow className="mt-5">{t('eyebrow')}</Eyebrow>
          <Heading as="h1" size="title" className="mt-4 max-w-[20ch]">
            {t.rich('heading', RICH_TEXT)}
          </Heading>
          <p className="mt-6 max-w-[58ch] text-lead text-ink-2">
            {t('intro', {name: COMPANY.name})}
          </p>

          <BlockReveal>
            <div className="mt-12 grid grid-cols-1 gap-10 md:grid-cols-2">
              {principles.map((item) => (
                <div key={item.number} className="border-t border-stone pt-6">
                  <p className="font-mono text-small text-muted tabular-nums">{item.number}</p>
                  <h2 className="mt-3 font-display text-heading font-normal text-ink">
                    {item.title}
                  </h2>
                  <p className="mt-3 max-w-[48ch] text-body text-ink-2">{item.body}</p>
                </div>
              ))}
            </div>
          </BlockReveal>
        </Container>
      </Section>

      <Section tone="paper2" pad="lg">
        <Container>
          <Eyebrow tone="paper2">{t('comparison.eyebrow')}</Eyebrow>
          <Heading as="h2" size="title" className="mt-4 max-w-[18ch]">
            {t.rich('comparison.heading', RICH_TEXT)}
          </Heading>

          <ComparisonTable
            caption={comparisonData.caption}
            headers={comparisonData.headers}
            rows={comparisonData.rows}
            className="mt-10"
          />
        </Container>
      </Section>

      <Section pad="lg">
        <Container>
          <div className="grid grid-cols-12 items-start gap-y-10 lg:gap-x-12">
            <div className="col-span-12 lg:col-span-7">
              <Eyebrow>{t('whatWeBuy.eyebrow')}</Eyebrow>
              <Heading as="h2" size="title" className="mt-4 max-w-[22ch]">
                {t.rich('whatWeBuy.heading', RICH_TEXT)}
              </Heading>
              <p className="mt-5 max-w-[56ch] text-lead text-ink-2">
                {t('whatWeBuy.intro', {
                  year: String(COMPANY.foundedYear),
                  name: COMPANY.name,
                  units: COMPANY.unitsAcquired,
                })}
              </p>

              <div className="mt-10 grid grid-cols-1 gap-x-8 gap-y-2 sm:grid-cols-2">
                {assetTypes.map((asset) => (
                  <div
                    key={asset.title}
                    className="grid grid-rows-[auto_1fr] border-t border-stone pt-5 sm:row-span-2 sm:grid-rows-subgrid"
                  >
                    <h3 className="font-display text-card text-ink">{asset.title}</h3>
                    <p className="mt-2 pb-6 text-small text-ink-2 sm:mt-1">{asset.body}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="col-span-12 lg:col-span-5">
              <ParallaxPhoto
                src={SITE_IMAGES.ochreBalconyApartmentFacade}
                alt={tImages('ochreBalconyApartmentFacade')}
                sizes="(max-width: 1023px) 92vw, 520px"
              />
            </div>
          </div>
        </Container>
      </Section>

      <CtaBand
        eyebrow={t('cta.eyebrow')}
        heading={t.rich('cta.heading', RICH_TEXT)}
        body={t('cta.body', {hours: COMPANY.offerHours})}
        ctaLabel={tCommon('ctaOffer')}
        phoneLabel={t('cta.phoneLabel')}
        tone="ink"
      />
    </>
  );
}
