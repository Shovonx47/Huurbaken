import type {Metadata} from 'next';
import {notFound} from 'next/navigation';
import {hasLocale} from 'next-intl';
import {getTranslations} from 'next-intl/server';

import {Accordion, type AccordionItemData} from '@/components/Accordion';
import {Container} from '@/components/Container';
import {CtaBand} from '@/components/CtaBand';
import {Eyebrow} from '@/components/Eyebrow';
import {Heading} from '@/components/Heading';
import {JsonLd} from '@/components/JsonLd';
import {PageBreadcrumbs} from '@/components/PageBreadcrumbs';
import {Section} from '@/components/Section';
import {COMPANY} from '@/content/company';
import {ROUTES} from '@/i18n/config';
import {buildMetadata} from '@/i18n/metadata';
import {routing} from '@/i18n/routing';
import {buildFaqPageJsonLd} from '@/lib/jsonld';
import {RICH_TEXT} from '@/lib/rich';

type PageProps = {
  params: Promise<{locale: string}>;
};

export async function generateMetadata({params}: PageProps): Promise<Metadata> {
  const {locale} = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  const t = await getTranslations({locale, namespace: 'faq'});

  return buildMetadata({
    locale,
    path: ROUTES.faq,
    title: t('meta.title'),
    description: t('meta.description', {
      commission: COMPANY.commission / 100,
      section: COMPANY.statutorySection,
      name: COMPANY.name,
    }),
  });
}

export default async function FaqPage({params}: PageProps) {
  const {locale} = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  const [t, tCommon] = await Promise.all([
    getTranslations({locale, namespace: 'faq'}),
    getTranslations({locale, namespace: 'common'}),
  ]);

  const groups: readonly {key: string; title: string; items: readonly AccordionItemData[]}[] = [
    {
      key: 'process',
      title: t('groups.process.title'),
      items: [
        {
          id: t('groups.process.items.q1.id'),
          question: t('groups.process.items.q1.question'),
          answer: t('groups.process.items.q1.answer', {hours: COMPANY.offerHours}),
        },
        {
          id: t('groups.process.items.q2.id'),
          question: t('groups.process.items.q2.question'),
          answer: t('groups.process.items.q2.answer', {
            min: COMPANY.closingWeeks.min,
            max: COMPANY.closingWeeks.max,
          }),
        },
        {
          id: t('groups.process.items.q3.id'),
          question: t('groups.process.items.q3.question'),
          answer: t('groups.process.items.q3.answer'),
        },
      ],
    },
    {
      key: 'tenants',
      title: t('groups.tenants.title'),
      items: [
        {
          id: t('groups.tenants.items.q1.id'),
          question: t('groups.tenants.items.q1.question'),
          answer: t('groups.tenants.items.q1.answer', {
            section: COMPANY.statutorySection,
            name: COMPANY.name,
          }),
        },
        {
          id: t('groups.tenants.items.q2.id'),
          question: t('groups.tenants.items.q2.question'),
          answer: t('groups.tenants.items.q2.answer'),
        },
        {
          id: t('groups.tenants.items.q3.id'),
          question: t('groups.tenants.items.q3.question'),
          answer: t('groups.tenants.items.q3.answer'),
        },
      ],
    },
    {
      key: 'price',
      title: t('groups.price.title'),
      items: [
        {
          id: t('groups.price.items.q1.id'),
          question: t('groups.price.items.q1.question'),
          answer: t('groups.price.items.q1.answer', {
            commission: COMPANY.commission / 100,
            name: COMPANY.name,
          }),
        },
        {
          id: t('groups.price.items.q2.id'),
          question: t('groups.price.items.q2.question'),
          answer: t('groups.price.items.q2.answer', {name: COMPANY.name}),
        },
        {
          id: t('groups.price.items.q3.id'),
          question: t('groups.price.items.q3.question'),
          answer: t('groups.price.items.q3.answer'),
        },
      ],
    },
    {
      key: 'privacy',
      title: t('groups.privacy.title'),
      items: [
        {
          id: t('groups.privacy.items.q1.id'),
          question: t('groups.privacy.items.q1.question'),
          answer: t('groups.privacy.items.q1.answer', {name: COMPANY.name}),
        },
        {
          id: t('groups.privacy.items.q2.id'),
          question: t('groups.privacy.items.q2.question'),
          answer: t('groups.privacy.items.q2.answer'),
        },
        {
          id: t('groups.privacy.items.q3.id'),
          question: t('groups.privacy.items.q3.question'),
          answer: t('groups.privacy.items.q3.answer'),
        },
      ],
    },
  ];

  const allFaqItems = groups.flatMap((group) =>
    group.items.map(({question, answer}) => ({question, answer})),
  );

  return (
    <>
      <JsonLd data={buildFaqPageJsonLd(allFaqItems)} />

      <Section pad="inner" className="pb-[var(--spacing-section-sm)]">
        <Container>
          <PageBreadcrumbs
            locale={locale}
            currentLabel={t('meta.title')}
            currentPath={ROUTES.faq}
          />

          <Eyebrow className="mt-5">{t('eyebrow')}</Eyebrow>
          <Heading as="h1" size="title" className="mt-4 max-w-[18ch]">
            {t.rich('heading', RICH_TEXT)}
          </Heading>
          <p className="mt-6 max-w-[58ch] text-lead text-ink-2">{t('intro')}</p>
        </Container>
      </Section>

      <Section tone="paper2" pad="lg">
        <Container>
          <div className="space-y-14">
            {groups.map((group, index) => (
              <div
                key={group.key}
                className="grid grid-cols-12 items-start gap-y-6 border-t border-stone pt-10 first:border-t-0 first:pt-0 lg:gap-x-10"
              >
                <div className="col-span-12 lg:col-span-4">
                  <Heading as="h2" size="heading">
                    {group.title}
                  </Heading>
                </div>
                <div className="col-span-12 lg:col-span-8">
                  <Accordion
                    items={group.items}
                    defaultOpenIds={index === 0 ? [group.items[0].id] : undefined}
                  />
                </div>
              </div>
            ))}
          </div>

          <p className="mt-14 max-w-[65ch] border-t border-stone pt-6 text-small text-ink-2">
            {t('legalNote')}
          </p>
        </Container>
      </Section>

      <CtaBand
        eyebrow={t('cta.eyebrow')}
        heading={t.rich('cta.heading', RICH_TEXT)}
        body={t('cta.body')}
        ctaLabel={tCommon('ctaOffer')}
        phoneLabel={t('cta.phoneLabel')}
        tone="ink"
      />
    </>
  );
}
