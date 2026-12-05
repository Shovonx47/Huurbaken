import type {Metadata} from 'next';
import {notFound} from 'next/navigation';
import {hasLocale} from 'next-intl';
import {getTranslations} from 'next-intl/server';

import {Container} from '@/components/Container';
import {Eyebrow} from '@/components/Eyebrow';
import {Heading} from '@/components/Heading';
import {PageBreadcrumbs} from '@/components/PageBreadcrumbs';
import {Section} from '@/components/Section';
import {COMPANY} from '@/content/company';
import {ROUTES} from '@/i18n/config';
import {buildMetadata} from '@/i18n/metadata';
import {routing} from '@/i18n/routing';
import {RICH_TEXT} from '@/lib/rich';

type PageProps = {
  params: Promise<{locale: string}>;
};

export async function generateMetadata({params}: PageProps): Promise<Metadata> {
  const {locale} = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  const t = await getTranslations({locale, namespace: 'legalNotice'});

  return buildMetadata({
    locale,
    path: ROUTES.legalNotice,
    title: t('meta.title'),
    description: t('meta.description', {name: COMPANY.brandName}),
  });
}

export default async function LegalNoticePage({params}: PageProps) {
  const {locale} = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  const t = await getTranslations({locale, namespace: 'legalNotice'});

  return (
    <Section pad="inner">
      <Container>
        <PageBreadcrumbs
          locale={locale}
          currentLabel={t('meta.title')}
          currentPath={ROUTES.legalNotice}
        />

        <div className="mt-5 max-w-[68ch]">
          <Eyebrow>{t('eyebrow')}</Eyebrow>
          <Heading as="h1" size="title" className="mt-4">
            {t.rich('heading', RICH_TEXT)}
          </Heading>
          <p className="mt-6 text-lead text-ink-2">{t('intro', {name: COMPANY.brandName})}</p>

          <div className="mt-10 space-y-8 border-t border-stone pt-8">
            <section className="space-y-2">
              <h2 className="font-display text-heading font-normal text-ink">
                {t('sections.company.title')}
              </h2>
              <p className="text-body whitespace-pre-line text-ink-2">
                {t('sections.company.body', {
                  legalName: COMPANY.legalName,
                  street: COMPANY.address.street,
                  postalCode: COMPANY.address.postalCode,
                  city: COMPANY.address.city,
                })}
              </p>
            </section>

            <section className="space-y-3 border-t border-stone pt-8">
              <h2 className="font-display text-heading font-normal text-ink">
                {t('sections.contact.title')}
              </h2>
              <dl className="space-y-2 text-body text-ink-2">
                <div className="flex flex-wrap gap-x-3">
                  <dt className="font-medium text-ink">{t('sections.contact.phoneLabel')}</dt>
                  <dd>
                    <a
                      href={`tel:${COMPANY.phone.replace(/\s/g, '')}`}
                      className="underline decoration-stone underline-offset-4 hover:decoration-ink"
                    >
                      {COMPANY.phone}
                    </a>
                  </dd>
                </div>
                <div className="flex flex-wrap gap-x-3">
                  <dt className="font-medium text-ink">{t('sections.contact.emailLabel')}</dt>
                  <dd>
                    <a
                      href={`mailto:${COMPANY.email}`}
                      className="underline decoration-stone underline-offset-4 hover:decoration-ink"
                    >
                      {COMPANY.email}
                    </a>
                  </dd>
                </div>
              </dl>
            </section>

            <section className="space-y-2 border-t border-stone pt-8">
              <h2 className="font-display text-heading font-normal text-ink">
                {t('sections.management.title')}
              </h2>
              <p className="text-body text-ink-2">
                {t('sections.management.body', {director: COMPANY.managingDirector})}
              </p>
            </section>

            <section className="space-y-2 border-t border-stone pt-8">
              <h2 className="font-display text-heading font-normal text-ink">
                {t('sections.register.title')}
              </h2>
              <p className="text-body whitespace-pre-line text-ink-2">
                {t('sections.register.body', {
                  court: COMPANY.registerCourt,
                  registerNumber: COMPANY.registerNumber,
                })}
              </p>
            </section>

            <section className="space-y-2 border-t border-stone pt-8">
              <h2 className="font-display text-heading font-normal text-ink">
                {t('sections.vat.title')}
              </h2>
              <p className="text-body text-ink-2">
                {t('sections.vat.body', {vatId: COMPANY.vatId})}
              </p>
            </section>

            <section className="space-y-2 border-t border-stone pt-8">
              <h2 className="font-display text-heading font-normal text-ink">
                {t('sections.editorial.title')}
              </h2>
              <p className="text-body whitespace-pre-line text-ink-2">
                {t('sections.editorial.body', {
                  director: COMPANY.managingDirector,
                  name: COMPANY.brandName,
                  street: COMPANY.address.street,
                  postalCode: COMPANY.address.postalCode,
                  city: COMPANY.address.city,
                })}
              </p>
            </section>

            <section className="space-y-2 border-t border-stone pt-8">
              <h2 className="font-display text-heading font-normal text-ink">
                {t('sections.dispute.title')}
              </h2>
              <p className="text-body text-ink-2">{t('sections.dispute.body')}</p>
            </section>
          </div>
        </div>
      </Container>
    </Section>
  );
}
