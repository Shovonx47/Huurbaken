/**
 * THE source of truth for this site's internationalisation.
 *
 * Locales, language names, route pathnames, time zone and format presets live
 * here and nowhere else. No other module may hardcode a locale code, a language
 * name or a route path — import from this file instead.
 *
 * Adding a page: one line in ROUTES.
 * Adding a language: one entry in LOCALES + LOCALE_META + messages/<locale>.json.
 */

export const LOCALES = ['nl', 'en', 'de', 'fr', 'it', 'es'] as const;

export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE = 'nl' satisfies Locale;

/**
 * The locale whose messages define the key shape every other locale must match
 * (used by the loaders in messages.ts and by scripts/check-i18n.ts).
 */
export const REFERENCE_LOCALE = 'en' satisfies Locale;

export type Direction = 'ltr' | 'rtl';

type LocaleMetaEntry = {
  /** The language's name in its own language, shown in the language switcher. */
  nativeName: string;
  /** English name, used in docs, logs and the styleguide. */
  englishName: string;
  /** Value for the `lang` attribute on <html>. */
  htmlLang: string;
  /** Value for `hreflang` alternates. */
  hreflang: string;
  /** Open Graph locale for this language. */
  ogLocale: string;
  /** Writing direction of the language. */
  dir: Direction;
};

/**
 * Typed as Record<Locale, …>: forgetting a locale is a compile error.
 */
export const LOCALE_META: Record<Locale, LocaleMetaEntry> = {
  nl: {
    nativeName: 'Nederlands',
    englishName: 'Dutch',
    htmlLang: 'nl',
    hreflang: 'nl',
    ogLocale: 'nl_NL',
    dir: 'ltr',
  },
  en: {
    nativeName: 'English',
    englishName: 'English',
    htmlLang: 'en',
    hreflang: 'en',
    ogLocale: 'en_GB',
    dir: 'ltr',
  },
  de: {
    nativeName: 'Deutsch',
    englishName: 'German',
    htmlLang: 'de',
    hreflang: 'de',
    ogLocale: 'de_DE',
    dir: 'ltr',
  },
  fr: {
    nativeName: 'Français',
    englishName: 'French',
    htmlLang: 'fr',
    hreflang: 'fr',
    ogLocale: 'fr_FR',
    dir: 'ltr',
  },
  it: {
    nativeName: 'Italiano',
    englishName: 'Italian',
    htmlLang: 'it',
    hreflang: 'it',
    ogLocale: 'it_IT',
    dir: 'ltr',
  },
  es: {
    nativeName: 'Español',
    englishName: 'Spanish',
    htmlLang: 'es',
    hreflang: 'es',
    ogLocale: 'es_ES',
    dir: 'ltr',
  },
};

/**
 * Every page of the site. The slug is identical in every locale, so each entry
 * is one pathname; PATHNAMES below fans it out per locale.
 */
export const ROUTES = {
  home: '/',
  howItWorks: '/how-it-works',
  whyHuurbaken: '/why-huurbaken',
  faq: '/faq',
  about: '/about',
  getAnOffer: '/get-an-offer',
  thankYou: '/thank-you',
  privacy: '/privacy',
  legalNotice: '/legal-notice',
  styleguide: '/styleguide',
} as const;

export type RouteKey = keyof typeof ROUTES;

/** Union of every pathname, used to type `href` props. */
export type RoutePath = (typeof ROUTES)[RouteKey];

/** ROUTES fanned out to the same slug in every locale, as next-intl expects. */
export const PATHNAMES = Object.fromEntries(
  Object.values(ROUTES).map((path) => [
    path,
    Object.fromEntries(LOCALES.map((locale) => [locale, path])),
  ]),
) as { [P in RoutePath]: Record<Locale, string> };

/** All dates, times and relative labels are rendered in Dutch time. */
export const TIME_ZONE = 'Europe/Amsterdam';

type NumberFormats = Record<string, Intl.NumberFormatOptions>;
type DateTimeFormats = Record<string, Intl.DateTimeFormatOptions>;

/**
 * Named presets, used through next-intl's formatters only
 * (`useFormatter().number(value, 'eur')` / `format.dateTime(date, 'medium')`).
 */
export const FORMATS = {
  number: {
    /** Whole euros: 412.000 €. */
    eur: { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 },
    /** Cents, for exact amounts. */
    eurPrecise: {
      style: 'currency',
      currency: 'EUR',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    },
    percent: { style: 'percent', maximumFractionDigits: 0 },
    /** Plain grouped integer, e.g. for counts. */
    integer: { maximumFractionDigits: 0 },
    /** Two decimals, for contrast ratios (12,37 in German, 12.37 in English). */
    ratio: { minimumFractionDigits: 2, maximumFractionDigits: 2 },
  } satisfies NumberFormats,
  dateTime: {
    short: { day: '2-digit', month: '2-digit', year: 'numeric' },
    medium: { day: 'numeric', month: 'long', year: 'numeric' },
    long: { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' },
    year: { year: 'numeric' },
  } satisfies DateTimeFormats,
};
