import {defineRouting} from 'next-intl/routing';

import {DEFAULT_LOCALE, LOCALES, PATHNAMES} from './config';

/**
 * Routing is derived from config.ts only. Every page is served under an
 * explicit locale prefix (`/nl`, `/en`, …) so a URL always states its language.
 */
export const routing = defineRouting({
  locales: LOCALES,
  defaultLocale: DEFAULT_LOCALE,
  pathnames: PATHNAMES,
  localePrefix: 'always',
});
