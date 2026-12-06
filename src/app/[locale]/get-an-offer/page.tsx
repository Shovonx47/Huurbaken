import type {Metadata} from 'next';
import {notFound} from 'next/navigation';
import {hasLocale} from 'next-intl';
import {getTranslations} from 'next-intl/server';

import {Container} from '@/components/Container';
import {Eyebrow} from '@/components/Eyebrow';
import {Heading} from '@/components/Heading';
import {PageBreadcrumbs} from '@/components/PageBreadcrumbs';
import {Section} from '@/components/Section';
import {TrackedPhoneLink, WhatsAppLink} from '@/components/TrackedContactLink';
import {LeadForm} from '@/components/leads/LeadForm';
import {COMPANY} from '@/content/company';
import {ROUTES} from '@/i18n/config';
import {buildMetadata} from '@/i18n/metadata';
import {Link} from '@/i18n/navigation';
import {routing} from '@/i18n/routing';
import {getServerEnv} from '@/lib/env';
import {RICH_TEXT} from '@/lib/rich';

// Server actions (lead processing, SMTP, webhook) run on the Node.js runtime,
// and the optional mail and webhook calls need more than the default budget.
export const runtime = 'nodejs';
export const maxDuration = 30;

type PageProps = {
  params: Promise<{locale: string}>;
};

export async function generateMetadata({params}: PageProps): Promise<Metadata> {
  const {locale} = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  const t = await getTranslations({locale, namespace: 'getAnOffer'});

  return buildMetadata({
    locale,
    path: ROUTES.getAnOffer,
    title: t('meta.title'),
    description: t('meta.description', {
      name: COMPANY.brandName,
      hours: COMPANY.offerHours,
    }),
  });
}

export default async function GetAnOfferPage({params}: PageProps) {
  const {locale} = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  const [t, tCommon] = await Promise.all([
    getTranslations({locale, namespace: 'getAnOffer'}),
    getTranslations({locale, namespace: 'common'}),
  ]);

  const envCheck = getServerEnv();
  const prepareItems = [t('prepare.i1'), t('prepare.i2'), t('prepare.i3')];

  return (
    <Section pad="inner">
      <Container>
        <PageBreadcrumbs
          locale={locale}
          currentLabel={t('meta.title')}
          currentPath={ROUTES.getAnOffer}
        />

        <div className="mt-5 max-w-[66ch]">
          <Eyebrow>{t('eyebrow')}</Eyebrow>
          <Heading as="h1" size="title" className="mt-4 max-w-[18ch]">
            {t.rich('heading', RICH_TEXT)}
          </Heading>
          <p className="mt-6 text-lead text-ink-2">
            {t('lead1', {hours: COMPANY.offerHours})}
          </p>
          <p className="mt-3 text-body text-ink-2">{t('lead2')}</p>
        </div>

        <div className="mt-10 grid grid-cols-12 items-start gap-y-10 lg:gap-x-10 xl:gap-x-12">
          <div className="col-span-12 min-w-0 lg:col-span-7">
            <LeadForm initialConfigured={envCheck.ok} />
          </div>

          <aside className="col-span-12 min-w-0 space-y-8 rounded-sm border border-stone bg-paper-2 p-6 sm:p-7 lg:sticky lg:top-24 lg:col-span-5 lg:p-8">
            <div>
              <Eyebrow tone="paper2">
                {t('sidebarEyebrow', {hours: COMPANY.offerHours})}
              </Eyebrow>
              <Heading as="h2" size="heading" className="mt-3">
                {t('detailsTitle')}
              </Heading>
            </div>

            <dl className="space-y-5 border-t border-stone pt-6">
              <div>
                <dt className="text-eyebrow text-ink-2 uppercase">{tCommon('phoneLabel')}</dt>
                <dd className="mt-1">
                  <TrackedPhoneLink
                    placement="get-an-offer-sidebar"
                    className="inline-flex min-h-[44px] items-center text-lead font-medium text-ink underline decoration-stone underline-offset-4 transition-colors duration-150 ease-brand hover:decoration-ink"
                  />
                </dd>
              </div>

              <div>
                <dt className="text-eyebrow text-ink-2 uppercase">{tCommon('emailLabel')}</dt>
                <dd className="mt-1">
                  <a
                    href={`mailto:${COMPANY.email}`}
                    className="inline-flex min-h-[44px] items-center text-lead font-medium text-ink underline decoration-stone underline-offset-4 transition-colors duration-150 ease-brand hover:decoration-ink"
                  >
                    {COMPANY.email}
                  </a>
                </dd>
              </div>

              <div>
                <dt className="text-eyebrow text-ink-2 uppercase">{tCommon('hoursLabel')}</dt>
                <dd className="mt-1 text-body text-ink">
                  {tCommon('hoursValue', {
                    open: COMPANY.officeHours.open,
                    close: COMPANY.officeHours.close,
                  })}
                </dd>
              </div>

              <div>
                <dt className="text-eyebrow text-ink-2 uppercase">{t('addressTitle')}</dt>
                <dd className="mt-1">
                  <address className="text-body whitespace-pre-line text-ink not-italic">
                    {t('address', {
                      name: COMPANY.brandName,
                      street: COMPANY.address.street,
                      postalCode: COMPANY.address.postalCode,
                    })}
                  </address>
                </dd>
              </div>
            </dl>

            <WhatsAppLink
              placement="get-an-offer-sidebar"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-sm border border-stone bg-paper px-4 py-2.5 text-small font-medium text-ink transition-colors duration-150 ease-brand hover:border-ink"
            />

            <div className="border-t border-stone pt-6">
              <Eyebrow tone="paper2">{t('prepare.eyebrow')}</Eyebrow>
              <h3 className="mt-2 font-display text-card font-normal text-ink">
                {t('prepare.heading')}
              </h3>
              <ul className="mt-4 space-y-2.5">
                {prepareItems.map((item) => (
                  <li key={item} className="flex items-start gap-3 text-small text-ink-2">
                    <span
                      aria-hidden
                      className="mt-2 size-1.5 shrink-0 rounded-full bg-amber-deep"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="border-t border-stone pt-5">
              <Link
                href={ROUTES.privacy}
                className="inline-flex min-h-[44px] items-center text-small font-medium text-ink underline decoration-stone underline-offset-4 hover:decoration-ink"
              >
                {t('privacyLink')}
              </Link>
            </div>
          </aside>
        </div>
      </Container>
    </Section>
  );
}
