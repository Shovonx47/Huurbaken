import type {Metadata} from 'next';
import {notFound} from 'next/navigation';
import {hasLocale} from 'next-intl';
import {getTranslations} from 'next-intl/server';

import {ButtonLink} from '@/components/Button';
import {Container} from '@/components/Container';
import {Eyebrow} from '@/components/Eyebrow';
import {Heading} from '@/components/Heading';
import {PageBreadcrumbs} from '@/components/PageBreadcrumbs';
import {Section} from '@/components/Section';
import {TrackedPhoneLink, WhatsAppLink} from '@/components/TrackedContactLink';
import {ThankYouWindow} from '@/components/leads/ThankYouWindow';
import {COMPANY} from '@/content/company';
import {Link} from '@/i18n/navigation';
import {ROUTES} from '@/i18n/config';
import {buildMetadata} from '@/i18n/metadata';
import {routing} from '@/i18n/routing';
import {isValidLeadReference} from '@/lib/leads/schema';
import {RICH_TEXT} from '@/lib/rich';

type PageProps = {
  params: Promise<{locale: string}>;
  searchParams: Promise<{ref?: string}>;
};

export async function generateMetadata({params}: PageProps): Promise<Metadata> {
  const {locale} = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  const t = await getTranslations({locale, namespace: 'thankYou'});

  return buildMetadata({
    locale,
    path: ROUTES.thankYou,
    title: t('meta.title'),
    description: t('meta.description', {
      name: COMPANY.brandName,
      hours: COMPANY.offerHours,
    }),
    noindex: true,
  });
}

export default async function ThankYouPage({params, searchParams}: PageProps) {
  const [{locale}, resolvedSearch] = await Promise.all([params, searchParams]);

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  const [t, tCommon] = await Promise.all([
    getTranslations({locale, namespace: 'thankYou'}),
    getTranslations({locale, namespace: 'common'}),
  ]);

  const validRef = isValidLeadReference(resolvedSearch.ref) ? resolvedSearch.ref : null;

  const nextSteps = [
    {number: t('steps.s1.number'), title: t('steps.s1.title'), body: t('steps.s1.body')},
    {
      number: t('steps.s2.number'),
      title: t('steps.s2.title', {hours: COMPANY.offerHours}),
      body: t('steps.s2.body', {hours: COMPANY.offerHours}),
    },
    {
      number: t('steps.s3.number'),
      title: t('steps.s3.title', {
        min: COMPANY.closingWeeks.min,
        max: COMPANY.closingWeeks.max,
      }),
      body: t('steps.s3.body', {
        min: COMPANY.closingWeeks.min,
        max: COMPANY.closingWeeks.max,
      }),
    },
  ];

  return (
    <Section pad="inner">
      <Container>
        <PageBreadcrumbs
          locale={locale}
          currentLabel={t('meta.title')}
          currentPath={ROUTES.thankYou}
        />

        <div className="mt-6 grid grid-cols-12 items-start gap-y-10 lg:gap-x-12">
          <div className="col-span-12 lg:col-span-8">
            <Eyebrow>{t('eyebrow')}</Eyebrow>
            <Heading as="h1" size="title" className="mt-4 max-w-[18ch]">
              {validRef
                ? t.rich('heading', RICH_TEXT)
                : t.rich('neutralHeading', RICH_TEXT)}
            </Heading>

            {validRef ? (
              <div className="mt-6 inline-flex flex-wrap items-center gap-3 rounded-sm border border-amber-deep/40 bg-paper-2 px-4 py-3">
                <span className="text-eyebrow text-ink-2 uppercase">{t('referenceLabel')}</span>
                <span
                  data-testid="lead-reference"
                  className="font-mono text-lead font-medium text-ink"
                >
                  {validRef}
                </span>
              </div>
            ) : null}

            <p className="mt-6 max-w-[56ch] text-lead text-ink-2">
              {validRef
                ? t('lead', {hours: COMPANY.offerHours})
                : t('neutralLead', {hours: COMPANY.offerHours})}
            </p>

            <div className="mt-12 border-t border-stone pt-10">
              <Eyebrow>{t('stepsEyebrow')}</Eyebrow>
              <Heading as="h2" size="heading" className="mt-3">
                {t('stepsHeading')}
              </Heading>
              <ol className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-3">
                {nextSteps.map((step) => (
                  <li
                    key={step.number}
                    className="rounded-sm border border-stone bg-paper-2/50 p-5"
                  >
                    <span className="font-mono text-eyebrow text-muted">{step.number}</span>
                    <h3 className="mt-2 font-display text-card font-normal text-ink">
                      {step.title}
                    </h3>
                    <p className="mt-2 text-small text-ink-2">{step.body}</p>
                  </li>
                ))}
              </ol>
            </div>

            <div className="mt-10 flex flex-wrap items-center gap-6 border-t border-stone pt-8">
              <ButtonLink href={ROUTES.home} variant="secondary" className="min-h-[44px]">
                {t('backHome')}
              </ButtonLink>
              <Link
                href={ROUTES.faq}
                className="inline-flex min-h-[44px] items-center text-body font-medium text-ink underline decoration-stone underline-offset-4 hover:decoration-ink"
              >
                {t('readFaq')}
              </Link>
              <TrackedPhoneLink
                placement="thank-you"
                className="inline-flex min-h-[44px] items-center text-body font-medium text-ink underline decoration-stone underline-offset-4 hover:decoration-ink"
              >
                {t('callLabel', {phone: COMPANY.phone})}
              </TrackedPhoneLink>
              <WhatsAppLink
                placement="thank-you"
                className="inline-flex min-h-[44px] items-center gap-2 text-body font-medium text-ink underline decoration-stone underline-offset-4 hover:decoration-ink"
              />
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-small text-muted">
              <span>
                {t('officeHoursNote', {
                  open: COMPANY.officeHours.open,
                  close: COMPANY.officeHours.close,
                })}
              </span>
              <span>
                {tCommon('emailLabel')}
                <a
                  href={`mailto:${COMPANY.email}`}
                  className="ml-1.5 underline decoration-stone underline-offset-2 hover:text-ink"
                >
                  {COMPANY.email}
                </a>
              </span>
            </div>
          </div>

          <aside className="col-span-12 lg:col-span-4">
            <ThankYouWindow />
          </aside>
        </div>
      </Container>
    </Section>
  );
}
