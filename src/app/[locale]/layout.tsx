import type {Metadata} from 'next';
import {Fraunces, Instrument_Sans} from 'next/font/google';
import {notFound} from 'next/navigation';
import {NextIntlClientProvider, hasLocale} from 'next-intl';
import {getMessages, getTranslations} from 'next-intl/server';
import type {ReactNode} from 'react';

import {ConsentManager} from '@/components/ConsentManager';
import {Footer} from '@/components/Footer';
import {Header} from '@/components/Header';
import {COMPANY} from '@/content/company';
import {FORMATS, LOCALES, LOCALE_META, TIME_ZONE} from '@/i18n/config';
import {routing} from '@/i18n/routing';
import {SITE} from '@/lib/site';
import {cn} from '@/lib/utils';
import {MotionProvider} from '@/motion/MotionProvider';
import {REDUCED_MOTION_BOOT_SCRIPT} from '@/motion/reduced-motion';

import '../globals.css';

const fraunces = Fraunces({
  subsets: ['latin', 'latin-ext'],
  style: ['normal', 'italic'],
  axes: ['opsz'],
  display: 'swap',
  variable: '--font-fraunces',
});

const instrumentSans = Instrument_Sans({
  subsets: ['latin', 'latin-ext'],
  display: 'swap',
  variable: '--font-instrument-sans',
});

type LocaleLayoutProps = {
  children: ReactNode;
  params: Promise<{locale: string}>;
};

/** Every page is generated at build time for all six locales. */
export function generateStaticParams() {
  return LOCALES.map((locale) => ({locale}));
}

export async function generateMetadata({params}: LocaleLayoutProps): Promise<Metadata> {
  const {locale} = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  const t = await getTranslations({locale, namespace: 'common.meta'});

  return {
    metadataBase: new URL(SITE.url),
    applicationName: SITE.name,
    title: {
      default: t('defaultTitle', {name: COMPANY.name}),
      template: t('titleTemplate', {name: COMPANY.name}),
    },
    description: t('defaultDescription', {
      name: COMPANY.name,
      min: COMPANY.closingWeeks.min,
      max: COMPANY.closingWeeks.max,
    }),
  };
}

export default async function LocaleLayout({children, params}: LocaleLayoutProps) {
  const {locale} = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  const [messages, t] = await Promise.all([getMessages(), getTranslations('common')]);
  const meta = LOCALE_META[locale];

  return (
    <html
      lang={meta.htmlLang}
      dir={meta.dir}
      suppressHydrationWarning
      className={cn(fraunces.variable, instrumentSans.variable)}
    >
      <head>
        <script
          // Safe static pre-paint script reading reduced-motion preference from localStorage.
          dangerouslySetInnerHTML={{__html: REDUCED_MOTION_BOOT_SCRIPT}}
        />
      </head>
      <body className="flex min-h-dvh flex-col bg-paper text-ink">
        <a
          href="#main"
          className="sr-only text-small focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-100 focus:rounded-sm focus:border focus:border-ink focus:bg-paper focus:px-4 focus:py-2 focus:text-ink"
        >
          {t('skipToContent')}
        </a>
        <NextIntlClientProvider
          locale={locale}
          messages={messages}
          timeZone={TIME_ZONE}
          formats={FORMATS}
        >
          <MotionProvider>
            <Header />
            <main id="main" className="flex-1">
              {children}
            </main>
            <Footer />
            <ConsentManager />
          </MotionProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
