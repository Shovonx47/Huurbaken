import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { hasLocale } from 'next-intl';
import { getTranslations } from 'next-intl/server';

import { BlockReveal } from '@/components/BlockReveal';
import { Container } from '@/components/Container';
import { CtaBand } from '@/components/CtaBand';
import { Eyebrow } from '@/components/Eyebrow';
import { Heading } from '@/components/Heading';
import { PageBreadcrumbs } from '@/components/PageBreadcrumbs';
import { ParallaxPhoto } from '@/components/ParallaxPhoto';
import { Section } from '@/components/Section';
import { TrackedPhoneLink } from '@/components/TrackedContactLink';
import { COMPANY } from '@/content/company';
import { ROUTES } from '@/i18n/config';
import { buildMetadata } from '@/i18n/metadata';
import { routing } from '@/i18n/routing';
import { SITE_IMAGES } from '@/lib/images';
import { RICH_TEXT } from '@/lib/rich';

type PageProps = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale } = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  const t = await getTranslations({ locale, namespace: 'about' });

  return buildMetadata({
    locale,
    path: ROUTES.about,
    title: t('meta.title'),
    description: t('meta.description', {
      year: String(COMPANY.foundedYear),
      name: COMPANY.name,
      units: COMPANY.unitsAcquired,
    }),
  });
}

export default async function AboutPage({ params }: PageProps) {
  const { locale } = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  const [t, tCommon, tImages] = await Promise.all([
    getTranslations({ locale, namespace: 'about' }),
    getTranslations({ locale, namespace: 'common' }),
    getTranslations({ locale, namespace: 'images' }),
  ]);

  const principles = [
    {
      number: t('principles.items.p1.number'),
      title: t('principles.items.p1.title'),
      body: t('principles.items.p1.body'),
    },
    {
      number: t('principles.items.p2.number'),
      title: t('principles.items.p2.title'),
      body: t('principles.items.p2.body'),
    },
    {
      number: t('principles.items.p3.number'),
      title: t('principles.items.p3.title'),
      body: t('principles.items.p3.body'),
    },
  ];

  const teamMembers = [
    {
      name: t('team.members.m1.name'),
      initials: t('team.members.m1.initials'),
      role: t('team.members.m1.role'),
      bio: t('team.members.m1.bio'),
    },
    {
      name: t('team.members.m2.name'),
      initials: t('team.members.m2.initials'),
      role: t('team.members.m2.role'),
      bio: t('team.members.m2.bio'),
    },
    {
      name: t('team.members.m3.name'),
      initials: t('team.members.m3.initials'),
      role: t('team.members.m3.role'),
      bio: t('team.members.m3.bio'),
    },
    {
      name: t('team.members.m4.name'),
      initials: t('team.members.m4.initials'),
      role: t('team.members.m4.role'),
      bio: t('team.members.m4.bio'),
    },
  ];

  return (
    <>
      <Section pad="inner">
        <Container>
          <PageBreadcrumbs
            locale={locale}
            currentLabel={t('meta.title')}
            currentPath={ROUTES.about}
          />

          <div className="mt-5 grid grid-cols-12 items-start gap-y-10 lg:gap-x-12">
            <div className="col-span-12 lg:col-span-7">
              <Eyebrow>{t('eyebrow')}</Eyebrow>
              <Heading as="h1" size="title" className="mt-4 max-w-[18ch]">
                {t.rich('heading', RICH_TEXT)}
              </Heading>
              <p className="mt-6 max-w-[56ch] text-lead text-ink-2">
                {t('intro', { year: String(COMPANY.foundedYear), name: COMPANY.name })}
              </p>

              <div className="mt-12 border-t border-stone pt-8">
                <Eyebrow>{t('story.eyebrow')}</Eyebrow>
                <Heading as="h2" size="heading" className="mt-3">
                  {t.rich('story.heading', {
                    ...RICH_TEXT,
                    units: COMPANY.unitsAcquired,
                    year: String(COMPANY.foundedYear),
                  })}
                </Heading>
                <p className="mt-4 max-w-[58ch] text-body text-ink-2">{t('story.p1')}</p>
                <p className="mt-4 max-w-[58ch] text-body text-ink-2">
                  {t('story.p2', {
                    name: COMPANY.name,
                    year: String(COMPANY.foundedYear),
                    units: COMPANY.unitsAcquired,
                  })}
                </p>
              </div>
            </div>

            <div className="col-span-12 lg:col-span-5">
              <ParallaxPhoto
                src={SITE_IMAGES.duskApartmentWindows}
                alt={tImages('duskApartmentWindows')}
                sizes="(max-width: 1023px) 92vw, 520px"
              />
            </div>
          </div>
        </Container>
      </Section>

      <Section tone="paper2" pad="lg">
        <Container>
          <div className="max-w-[68ch]">
            <Eyebrow tone="paper2">{t('nameStory.eyebrow')}</Eyebrow>
            <Heading as="h2" size="title" className="mt-4">
              {t.rich('nameStory.heading', { ...RICH_TEXT, name: COMPANY.name })}
            </Heading>
            <p className="mt-5 text-lead text-ink-2">{t('nameStory.body')}</p>
          </div>

          <div className="mt-16 border-t border-stone pt-12">
            <Eyebrow tone="paper2">{t('principles.eyebrow')}</Eyebrow>
            <Heading as="h2" size="heading" className="mt-3">
              {t('principles.heading')}
            </Heading>

            <div className="mt-10 grid grid-cols-1 gap-10 md:grid-cols-3">
              {principles.map((item) => (
                <div key={item.number} className="border-t border-stone pt-5">
                  <p className="font-mono text-small text-ink-2 tabular-nums">{item.number}</p>
                  <h3 className="mt-2 font-display text-heading font-normal text-ink">
                    {item.title}
                  </h3>
                  <p className="mt-3 text-small text-ink-2">{item.body}</p>
                </div>
              ))}
            </div>
          </div>
        </Container>
      </Section>

      <Section pad="lg">
        <Container>
          <Eyebrow>{t('team.eyebrow')}</Eyebrow>
          <Heading as="h2" size="title" className="mt-4 max-w-[18ch]">
            {t('team.heading')}
          </Heading>
          <p className="mt-5 max-w-[56ch] text-lead text-ink-2">{t('team.intro')}</p>

          <BlockReveal>
            <div className="mt-12 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
              {teamMembers.map((member) => (
                <div key={member.initials} className="border-t border-stone pt-6">
                  <div
                    aria-hidden
                    className="flex size-11 items-center justify-center rounded-sm bg-ink font-mono text-small text-paper"
                  >
                    {member.initials}
                  </div>
                  <h3 className="mt-4 font-display text-heading font-normal text-ink">
                    {member.name}
                  </h3>
                  <p className="mt-1 text-small font-medium text-muted">{member.role}</p>
                  <p className="mt-3 text-small text-ink-2">{member.bio}</p>
                </div>
              ))}
            </div>
          </BlockReveal>

          <div className="mt-16 border-t border-stone pt-12">
            <Eyebrow>{t('office.eyebrow')}</Eyebrow>
            <Heading as="h2" size="heading" className="mt-3">
              {t('office.heading')}
            </Heading>
            <div className="mt-6 grid grid-cols-1 gap-8 sm:grid-cols-3">
              <address className="text-body whitespace-pre-line text-ink-2 not-italic">
                {t('office.address', {
                  name: COMPANY.brandName,
                  street: COMPANY.address.street,
                  postalCode: COMPANY.address.postalCode,
                })}
              </address>
              <div>
                <p className="text-eyebrow text-muted uppercase">{tCommon('phoneLabel')}</p>
                <TrackedPhoneLink
                  placement="about-office"
                  className="mt-1 inline-block text-lead font-medium text-ink transition-colors duration-150 ease-brand hover:text-ink-2"
                />
              </div>
              <div>
                <p className="text-eyebrow text-muted uppercase">{tCommon('emailLabel')}</p>
                <a
                  href={`mailto:${COMPANY.email}`}
                  className="mt-1 inline-block text-lead font-medium text-ink transition-colors duration-150 ease-brand hover:text-ink-2"
                >
                  {COMPANY.email}
                </a>
              </div>
            </div>
          </div>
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
