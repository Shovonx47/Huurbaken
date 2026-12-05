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

  const t = await getTranslations({locale, namespace: 'privacy'});

  return buildMetadata({
    locale,
    path: ROUTES.privacy,
    title: t('meta.title'),
    description: t('meta.description', {name: COMPANY.brandName}),
  });
}

export default async function PrivacyPage({params}: PageProps) {
  const {locale} = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  const t = await getTranslations({locale, namespace: 'privacy'});

  const sections = [
    {
      title: t('sections.controller.title'),
      body: t('sections.controller.body', {
        legalName: COMPANY.legalName,
        street: COMPANY.address.street,
        postalCode: COMPANY.address.postalCode,
        city: COMPANY.address.city,
        email: COMPANY.privacyEmail,
        phone: COMPANY.phone,
      }),
    },
    {title: t('sections.data.title'), body: t('sections.data.body')},
    {title: t('sections.purposes.title'), body: t('sections.purposes.body')},
    {title: t('sections.processors.title'), body: t('sections.processors.body')},
    {title: t('sections.transfers.title'), body: t('sections.transfers.body')},
    {
      title: t('sections.retention.title'),
      body: t('sections.retention.body', {months: COMPANY.leadRetentionMonths}),
    },
    {title: t('sections.storage.title'), body: t('sections.storage.body')},
    {
      title: t('sections.rights.title'),
      body: t('sections.rights.body', {
        authority: COMPANY.dataProtectionAuthority.name,
        authorityUrl: COMPANY.dataProtectionAuthority.url,
      }),
    },
    {
      title: t('sections.contact.title'),
      body: t('sections.contact.body', {
        email: COMPANY.privacyEmail,
        city: COMPANY.address.city,
      }),
    },
  ];

  return (
    <Section pad="inner">
      <Container>
        <PageBreadcrumbs
          locale={locale}
          currentLabel={t('meta.title')}
          currentPath={ROUTES.privacy}
        />

        <div className="mt-5 max-w-[68ch]">
          <Eyebrow>{t('eyebrow')}</Eyebrow>
          <Heading as="h1" size="title" className="mt-4">
            {t.rich('heading', RICH_TEXT)}
          </Heading>
          <p className="mt-6 text-lead text-ink-2">{t('intro', {name: COMPANY.brandName})}</p>

          <div className="mt-10 space-y-8 border-t border-stone pt-8">
            {sections.map((section) => (
              <section
                key={section.title}
                className="space-y-2 border-b border-stone pb-8 last:border-b-0 last:pb-0"
              >
                <h2 className="font-display text-heading font-normal text-ink">{section.title}</h2>
                <p className="text-body text-ink-2">{section.body}</p>
              </section>
            ))}
          </div>
        </div>
      </Container>
    </Section>
  );
}
