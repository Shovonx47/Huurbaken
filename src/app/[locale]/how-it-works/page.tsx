import {Check} from 'lucide-react';
import type {Metadata} from 'next';
import {notFound} from 'next/navigation';
import {hasLocale} from 'next-intl';
import {getTranslations} from 'next-intl/server';

import {BlockReveal} from '@/components/BlockReveal';
import {Container} from '@/components/Container';
import {CtaBand} from '@/components/CtaBand';
import {DetailedProcess} from '@/components/DetailedProcess';
import {Eyebrow} from '@/components/Eyebrow';
import {Heading} from '@/components/Heading';
import {PageBreadcrumbs} from '@/components/PageBreadcrumbs';
import {ParallaxPhoto} from '@/components/ParallaxPhoto';
import {Section} from '@/components/Section';
import {COMPANY} from '@/content/company';
import {ROUTES} from '@/i18n/config';
import {buildMetadata} from '@/i18n/metadata';
import {routing} from '@/i18n/routing';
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

  const t = await getTranslations({locale, namespace: 'howItWorks'});

  return buildMetadata({
    locale,
    path: ROUTES.howItWorks,
    title: t('meta.title'),
    description: t('meta.description', {
      min: COMPANY.closingWeeks.min,
      max: COMPANY.closingWeeks.max,
    }),
  });
}

export default async function HowItWorksPage({params}: PageProps) {
  const {locale} = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  const [t, tCommon, tImages, tMotion] = await Promise.all([
    getTranslations({locale, namespace: 'howItWorks'}),
    getTranslations({locale, namespace: 'common'}),
    getTranslations({locale, namespace: 'images'}),
    getTranslations({locale, namespace: 'motion'}),
  ]);

  const steps = [
    {
      number: t('steps.s1.number'),
      title: t('steps.s1.title'),
      body: t('steps.s1.body', {minutes: COMPANY.formMinutes}),
    },
    {
      number: t('steps.s2.number'),
      title: t('steps.s2.title', {hours: COMPANY.offerHours}),
      body: t('steps.s2.body', {hours: COMPANY.offerHours}),
    },
    {
      number: t('steps.s3.number'),
      title: t('steps.s3.title'),
      body: t('steps.s3.body'),
    },
    {
      number: t('steps.s4.number'),
      title: t('steps.s4.title'),
      body: t('steps.s4.body'),
    },
    {
      number: t('steps.s5.number'),
      title: t('steps.s5.title'),
      body: t('steps.s5.body', {
        min: COMPANY.closingWeeks.min,
        max: COMPANY.closingWeeks.max,
        name: COMPANY.name,
      }),
    },
  ];

  const checklistItems = [
    t('checklist.items.i1'),
    t('checklist.items.i2'),
    t('checklist.items.i3'),
    t('checklist.items.i4'),
    t('checklist.items.i5'),
  ];

  return (
    <>
      <Section pad="inner">
        <Container>
          <PageBreadcrumbs
            locale={locale}
            currentLabel={t('meta.title')}
            currentPath={ROUTES.howItWorks}
          />

          <DetailedProcess
            introSlot={
              <>
                <Eyebrow>{t('eyebrow')}</Eyebrow>
                <Heading as="h1" size="title" className="mt-4 max-w-[16ch]">
                  {t.rich('heading', RICH_TEXT)}
                </Heading>
                <p className="mt-6 max-w-[46ch] text-lead text-ink-2">
                  {t('intro', {name: COMPANY.name})}
                </p>
              </>
            }
            stepsHeaderSlot={
              <>
                <Eyebrow>{t('steps.eyebrow')}</Eyebrow>
                <Heading as="h2" size="heading" className="mt-3">
                  {t.rich('steps.heading', RICH_TEXT)}
                </Heading>
              </>
            }
            steps={steps}
            sceneAlt={tMotion('posters.processAlt')}
          />
        </Container>
      </Section>

      <Section tone="paper2" pad="lg">
        <Container>
          <div className="grid grid-cols-12 items-center gap-y-10 lg:gap-x-12">
            <div className="col-span-12 lg:col-span-7">
              <Eyebrow tone="paper2">{t('checklist.eyebrow')}</Eyebrow>
              <Heading as="h2" size="title" className="mt-4 max-w-[18ch]">
                {t.rich('checklist.heading', RICH_TEXT)}
              </Heading>
              <BlockReveal>
                <p className="mt-5 max-w-[54ch] text-lead text-ink-2">{t('checklist.intro')}</p>

                <ul className="mt-8 space-y-4">
                  {checklistItems.map((item) => (
                    <li key={item} className="flex items-start gap-3 text-body text-ink">
                      <span
                        aria-hidden
                        className="mt-1 flex size-5 shrink-0 items-center justify-center rounded-full bg-ink text-paper"
                      >
                        <Check className="size-3.5" strokeWidth={2.2} />
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </BlockReveal>
            </div>

            <div className="col-span-12 lg:col-span-5">
              <ParallaxPhoto
                src={SITE_IMAGES.brickFacadeAmberBlinds}
                alt={tImages('brickFacadeAmberBlinds')}
                sizes="(max-width: 1023px) 92vw, 520px"
              />
            </div>
          </div>
        </Container>
      </Section>

      <Section pad="lg">
        <Container>
          <div className="max-w-[68ch]">
            <Eyebrow>{t('tenants.eyebrow')}</Eyebrow>
            <Heading as="h2" size="title" className="mt-4">
              {t.rich('tenants.heading', RICH_TEXT)}
            </Heading>
            <BlockReveal>
              <p className="mt-6 text-lead text-ink-2">
                {t('tenants.p1', {section: COMPANY.statutorySection, name: COMPANY.name})}
              </p>
              <p className="mt-5 text-body text-ink-2">{t('tenants.p2')}</p>
            </BlockReveal>
          </div>
        </Container>
      </Section>

      <CtaBand
        eyebrow={t('cta.eyebrow')}
        heading={t.rich('cta.heading', RICH_TEXT)}
        body={t('cta.body', {hours: COMPANY.offerHours})}
        ctaLabel={tCommon('ctaOffer')}
        phoneLabel={t('cta.phoneLabel')}
        beaconVariant="compact"
        tone="ink"
      />
    </>
  );
}
