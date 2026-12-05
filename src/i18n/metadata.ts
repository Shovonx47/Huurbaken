import type {Metadata} from 'next';

import {DEFAULT_LOCALE, LOCALE_META, LOCALES, type Locale, type RoutePath} from './config';
import {getPathname} from './navigation';
import {SITE} from '@/lib/site';

type BuildMetadataInput = {
  locale: Locale;
  path: RoutePath;
  title: string;
  description: string;
  /** Pages kept out of search engines (the styleguide). */
  noindex?: boolean;
};

/**
 * The only way this app produces page metadata. Canonical URL, hreflang
 * alternates (six locales plus x-default) and Open Graph locales are all
 * derived from config.ts, so a new language or route cannot be forgotten here.
 */
export function buildMetadata({
  locale,
  path,
  title,
  description,
  noindex = false,
}: BuildMetadataInput): Metadata {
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
    },
    robots: noindex ? {index: false, follow: false} : {index: true, follow: true},
  };
}
