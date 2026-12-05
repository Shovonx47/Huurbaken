import type {Metadata} from 'next';
import {getTranslations} from 'next-intl/server';

import {DEFAULT_LOCALE, LOCALE_META, LOCALES, type Locale, type RoutePath} from './config';
import {getPathname} from './navigation';
import {SITE} from '@/lib/site';

type BuildMetadataInput = {
  locale: Locale;
  path: RoutePath;
  title: string;
  description: string;
  /** Pages kept out of search engines (the styleguide, the thank-you page). */
  noindex?: boolean;
};

/**
 * The only way this app produces page metadata. Canonical URL, hreflang
 * alternates (six locales plus x-default), Open Graph locales, the share image
 * and its localized alt text are all derived from config.ts and messages, so a
 * new language or route cannot be forgotten here.
 */
export async function buildMetadata({
  locale,
  path,
  title,
  description,
  noindex = false,
}: BuildMetadataInput): Promise<Metadata> {
  const tMeta = await getTranslations({locale, namespace: 'common.meta'});

  const urlFor = (targetLocale: Locale) =>
    new URL(getPathname({locale: targetLocale, href: path}), SITE.url).toString();

  const languages: Record<string, string> = Object.fromEntries(
    LOCALES.map((targetLocale) => [LOCALE_META[targetLocale].hreflang, urlFor(targetLocale)]),
  );
  languages['x-default'] = urlFor(DEFAULT_LOCALE);

  const alternateLocale = LOCALES.filter((other) => other !== locale).map(
    (other) => LOCALE_META[other].ogLocale,
  );

  const canonical = urlFor(locale);
  const imageUrl = new URL(`/og/${locale}.png`, SITE.url).toString();
  const imageAlt = tMeta('ogImageAlt', {name: SITE.name});

  return {
    title,
    description,
    alternates: {
      canonical,
      languages,
    },
    openGraph: {
      type: 'website',
      url: canonical,
      siteName: SITE.name,
      title,
      description,
      locale: LOCALE_META[locale].ogLocale,
      alternateLocale,
      images: [
        {
          url: imageUrl,
          width: 1200,
          height: 630,
          alt: imageAlt,
          type: 'image/png',
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [imageUrl],
    },
    robots: noindex ? {index: false, follow: false} : {index: true, follow: true},
  };
}
