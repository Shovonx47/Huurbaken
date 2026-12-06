import type {Metadata} from 'next';
import {notFound} from 'next/navigation';
import {hasLocale} from 'next-intl';
import {getTranslations} from 'next-intl/server';

import {Accordion, type AccordionItemData} from '@/components/Accordion';
import {BlockReveal} from '@/components/BlockReveal';
import {ButtonLink} from '@/components/Button';
import {ComparisonTable} from '@/components/ComparisonTable';
import {CondensedProcess, type ProcessStepItem} from '@/components/CondensedProcess';
import {Container} from '@/components/Container';
import {CtaBand} from '@/components/CtaBand';
import {DurationBars, type DurationBarItem} from '@/components/DurationBars';
import {Eyebrow} from '@/components/Eyebrow';
import {Heading} from '@/components/Heading';
import {JsonLd} from '@/components/JsonLd';
import {Quote} from '@/components/Quote';
import {Section} from '@/components/Section';
import {StatStrip} from '@/components/StatStrip';
import {COMPANY} from '@/content/company';
import {ROUTES} from '@/i18n/config';
import {buildMetadata} from '@/i18n/metadata';
import {routing} from '@/i18n/routing';
import {buildComparisonData} from '@/lib/comparison';
import {buildOrganizationJsonLd, buildWebSiteJsonLd} from '@/lib/jsonld';
import {RICH_TEXT} from '@/lib/rich';
import {HeroScene} from '@/three/HeroScene';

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

  const tMeta = await getTranslations({locale, namespace: 'common.meta'});

  return buildMetadata({
    locale,
    path: ROUTES.home,
    title: tMeta('defaultTitle', {name: COMPANY.name}),
    description: tMeta('defaultDescription', {
      name: COMPANY.name,
      min: COMPANY.closingWeeks.min,
      max: COMPANY.closingWeeks.max,
    }),
  });
}

export default async function HomePage({params}: HomePageProps) {
  const {locale} = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  const [t, tTable, tCommon, tMeta, tMotion] = await Promise.all([
    getTranslations({locale, namespace: 'home'}),
    getTranslations({locale, namespace: 'home.comparison.table'}),
    getTranslations({locale, namespace: 'common'}),
    getTranslations({locale, namespace: 'common.meta'}),
    getTranslations({locale, namespace: 'motion'}),
  ]);

  const description = tMeta('defaultDescription', {
    name: COMPANY.name,
    min: COMPANY.closingWeeks.min,
    max: COMPANY.closingWeeks.max,
  });

  const stats = [
    {label: t('stats.offerLabel'), kind: 'integer' as const, value: COMPANY.offerHours},
    {label: t('stats.commissionLabel'), kind: 'percent' as const, value: COMPANY.commission},
    {
      label: t('stats.closingLabel'),
      kind: 'range' as const,
      value: COMPANY.closingWeeks.min,
      maxValue: COMPANY.closingWeeks.max,
    },
    {
      label: t('stats.unitsLabel', {year: String(COMPANY.foundedYear)}),
      kind: 'plus' as const,
      value: COMPANY.unitsAcquired,
    },
  ];

  const processSteps: readonly ProcessStepItem[] = [
    {
      number: t('process.steps.s1.number'),
      title: t('process.steps.s1.title'),
      summary: t('process.steps.s1.summary', {minutes: COMPANY.formMinutes}),
    },
    {
      number: t('process.steps.s2.number'),
      title: t('process.steps.s2.title', {hours: COMPANY.offerHours}),
      summary: t('process.steps.s2.summary', {hours: COMPANY.offerHours}),
    },
    {
      number: t('process.steps.s3.number'),
      title: t('process.steps.s3.title'),
      summary: t('process.steps.s3.summary', {
        min: COMPANY.closingWeeks.min,
        max: COMPANY.closingWeeks.max,
        name: COMPANY.name,
      }),
    },
  ];

  const durationBars: readonly DurationBarItem[] = [
    {
      id: 'market',
      label: t('comparison.bars.marketLabel'),
      valueLabel: t('comparison.bars.marketValue', {
        min: COMPANY.marketWeeks.min,
        max: COMPANY.marketWeeks.max,
      }),
      proportion: 1,
    },
    {
      id: 'huurbaken',
      label: t('comparison.bars.huurbakenLabel', {name: COMPANY.name}),
      valueLabel: t('comparison.bars.huurbakenValue', {
        min: COMPANY.closingWeeks.min,
        max: COMPANY.closingWeeks.max,
      }),
      proportion: COMPANY.closingWeeks.max / COMPANY.marketWeeks.max,
      highlight: true,
    },
  ];

  const comparisonData = buildComparisonData(tTable);

  const testimonials = [
    {
      quote: t('testimonials.items.q1.quote'),
      author: t('testimonials.items.q1.author'),
      meta: t('testimonials.items.q1.meta'),
    },
    {
      quote: t('testimonials.items.q2.quote'),
      author: t('testimonials.items.q2.author'),
      meta: t('testimonials.items.q2.meta'),
    },
    {
      quote: t('testimonials.items.q3.quote', {section: COMPANY.statutorySection}),
      author: t('testimonials.items.q3.author'),
      meta: t('testimonials.items.q3.meta'),
    },
  ];

  const faqItems: readonly AccordionItemData[] = [
    {
      id: t('faq.items.q1.id'),
      question: t('faq.items.q1.question'),
      answer: t('faq.items.q1.answer', {hours: COMPANY.offerHours}),
    },
    {
      id: t('faq.items.q2.id'),
      question: t('faq.items.q2.question'),
      answer: t('faq.items.q2.answer', {
        name: COMPANY.name,
        section: COMPANY.statutorySection,
      }),
    },
    {
      id: t('faq.items.q3.id'),
      question: t('faq.items.q3.question'),
      answer: t('faq.items.q3.answer', {
        commission: COMPANY.commission / 100,
        name: COMPANY.name,
      }),
    },
    {
      id: t('faq.items.q4.id'),
      question: t('faq.items.q4.question'),
      answer: t('faq.items.q4.answer'),
    },
  ];

  return (
    <>
      <JsonLd data={buildOrganizationJsonLd(description)} />
      <JsonLd data={buildWebSiteJsonLd(locale, COMPANY.name, description)} />

      {/* 1. Hero with 3-fact bar */}
      <Section pad="lg" className="overflow-x-clip">
        <Container>
          <div className="grid grid-cols-12 items-start gap-y-10 lg:items-center lg:gap-x-10 xl:gap-x-12">
            <div className="col-span-12 lg:col-span-5">
              <Eyebrow>{t('eyebrow')}</Eyebrow>
              <Heading as="h1" size="display" className="mt-5 max-w-[17ch]">
                {t.rich('headline', RICH_TEXT)}
              </Heading>
              <p className="mt-6 max-w-[46ch] text-lead text-ink-2">
                {t('lead', {name: COMPANY.name, hours: COMPANY.offerHours})}
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-4">
                <ButtonLink href={ROUTES.getAnOffer} size="lg" className="w-full justify-center sm:w-auto">
                  {tCommon('ctaOffer')}
                </ButtonLink>
                <ButtonLink href={ROUTES.howItWorks} variant="secondary" size="lg" className="w-full justify-center sm:w-auto">
                  {t('secondaryCta')}
                </ButtonLink>
              </div>
            </div>

            <div className="col-span-12 lg:col-span-7">
              <div className="h-[46svh] min-h-[260px] sm:h-[52svh] lg:h-[min(72svh,620px)] lg:w-[calc(100%+max(0px,(100vw-80rem)/2)+var(--spacing-gutter))]">
                <HeroScene alt={tMotion('posters.heroAlt')} />
              </div>
            </div>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 border-t border-stone pt-8 sm:grid-cols-3 sm:gap-8">
            <div>
              <p className="text-eyebrow tracking-wide text-muted uppercase">
                {t('facts.valuation.label')}
              </p>
              <p className="mt-1 text-body font-medium text-ink">
                {t('facts.valuation.value', {hours: COMPANY.offerHours})}
              </p>
            </div>
            <div>
              <p className="text-eyebrow tracking-wide text-muted uppercase">
                {t('facts.closing.label')}
              </p>
              <p className="mt-1 text-body font-medium text-ink">
                {t('facts.closing.value', {
                  min: COMPANY.closingWeeks.min,
                  max: COMPANY.closingWeeks.max,
                })}
              </p>
            </div>
            <div>
              <p className="text-eyebrow tracking-wide text-muted uppercase">
                {t('facts.cost.label')}
              </p>
              <p className="mt-1 text-body font-medium text-ink">
                {t('facts.cost.value', {commission: COMPANY.commission})}
              </p>
            </div>
          </div>
        </Container>
      </Section>

      {/* 2. Key metrics band */}
      <section className="bg-paper pb-16 sm:pb-20">
        <Container>
          <StatStrip items={stats} />
        </Container>
      </section>

      {/* 3. Condensed 3-step process */}
      <Section tone="paper2" pad="lg">
        <Container>
          <Eyebrow tone="paper2">{t('process.eyebrow')}</Eyebrow>
          <Heading as="h2" size="title" className="mt-4 max-w-[18ch]">
            {t.rich('process.heading', RICH_TEXT)}
          </Heading>
          <p className="mt-5 max-w-[54ch] text-lead text-ink-2">{t('process.intro')}</p>
          <div className="mt-12">
            <CondensedProcess
              steps={processSteps}
              ctaLabel={t('process.cta')}
              ctaHref={ROUTES.howItWorks}
              sceneAlt={tMotion('posters.processAlt')}
            />
          </div>
        </Container>
      </Section>

      {/* 4. Direct sale vs. open market comparison */}
      <Section pad="lg">
        <Container>
          <Eyebrow>{t('comparison.eyebrow')}</Eyebrow>
          <Heading as="h2" size="title" className="mt-4 max-w-[18ch]">
            {t.rich('comparison.heading', RICH_TEXT)}
          </Heading>
          <p className="mt-5 max-w-[56ch] text-lead text-ink-2">{t('comparison.intro')}</p>
          <DurationBars items={durationBars} className="mt-12 max-w-[68ch]" />
          <BlockReveal>
            <ComparisonTable
              caption={comparisonData.caption}
              headers={comparisonData.headers}
              rows={comparisonData.rows}
              className="mt-14"
            />
          </BlockReveal>
        </Container>
      </Section>

      {/* 5. Owner testimonials */}
      <Section tone="paper2" pad="lg">
        <Container>
          <Eyebrow tone="paper2">{t('testimonials.eyebrow')}</Eyebrow>
          <Heading as="h2" size="title" className="mt-4 max-w-[18ch]">
            {t.rich('testimonials.heading', RICH_TEXT)}
          </Heading>
          <BlockReveal>
            <div className="mt-12 grid grid-cols-1 gap-10 md:grid-cols-3">
              {testimonials.map((item) => (
                <Quote key={item.author} quote={item.quote} author={item.author} meta={item.meta} />
              ))}
            </div>
          </BlockReveal>
        </Container>
      </Section>

      {/* 6. FAQ teaser */}
      <Section pad="lg">
        <Container>
          <Eyebrow>{t('faq.eyebrow')}</Eyebrow>
          <Heading as="h2" size="title" className="mt-4 max-w-[18ch]">
            {t.rich('faq.heading', RICH_TEXT)}
          </Heading>
          <Accordion
            items={faqItems}
            defaultOpenIds={[faqItems[0].id]}
            className="mt-12 max-w-[72ch]"
          />
          <div className="mt-10">
            <ButtonLink href={ROUTES.faq} variant="secondary">
              {t('faq.cta')}
            </ButtonLink>
          </div>
        </Container>
      </Section>

      {/* 7. Closing CTA band */}
      <CtaBand
        eyebrow={t('cta.eyebrow')}
        heading={t.rich('cta.heading', RICH_TEXT)}
        body={t('cta.body', {hours: COMPANY.offerHours})}
        ctaLabel={tCommon('ctaOffer')}
        phoneLabel={t('cta.phoneLabel')}
        beaconVariant="full"
      />
    </>
  );
}
