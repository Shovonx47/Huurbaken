import type {MetadataRoute} from 'next';

import {DEFAULT_LOCALE, LOCALE_META, LOCALES, ROUTES, type RoutePath} from '@/i18n/config';
import {getPathname} from '@/i18n/navigation';
import {SITE} from '@/lib/site';

const INDEXABLE_PATHS: readonly RoutePath[] = (
  Object.values(ROUTES) as readonly RoutePath[]
).filter((path) => path !== ROUTES.styleguide && path !== ROUTES.thankYou);

// Stable for one production build; search engines only need a truthful timestamp.
const LAST_MODIFIED = new Date();

export default function sitemap(): MetadataRoute.Sitemap {
  return INDEXABLE_PATHS.flatMap((path) => {
    const languages = Object.fromEntries(
      LOCALES.map((locale) => [
        LOCALE_META[locale].hreflang,
        new URL(getPathname({locale, href: path}), SITE.url).toString(),
      ]),
    );
    languages['x-default'] = new URL(
      getPathname({locale: DEFAULT_LOCALE, href: path}),
      SITE.url,
    ).toString();

    return LOCALES.map((locale) => ({
      url: new URL(getPathname({locale, href: path}), SITE.url).toString(),
      lastModified: LAST_MODIFIED,
      changeFrequency: path === ROUTES.home ? ('weekly' as const) : ('monthly' as const),
      priority: path === ROUTES.home ? 1 : path === ROUTES.getAnOffer ? 0.9 : 0.7,
      alternates: {languages},
    }));
  });
}
