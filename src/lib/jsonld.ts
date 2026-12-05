import type {BreadcrumbList, FAQPage, Organization, Thing, WebSite, WithContext} from 'schema-dts';

import {COMPANY} from '@/content/company';
import {LOCALE_META, type Locale, type RoutePath} from '@/i18n/config';
import {getPathname} from '@/i18n/navigation';
import {SITE} from '@/lib/site';

/**
 * Builds absolute canonical URLs for structured data using the single-source
 * route definitions in `src/i18n/config.ts`.
 */
function absoluteUrl(locale: Locale, path: RoutePath): string {
  return new URL(getPathname({locale, href: path}), SITE.url).toString();
}

export function buildOrganizationJsonLd(description: string): WithContext<Organization> {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: COMPANY.brandName,
    legalName: COMPANY.legalName,
    url: SITE.url,
    logo: new URL('/icons/icon-512.png', SITE.url).toString(),
    email: COMPANY.email,
    telephone: COMPANY.phone,
    foundingDate: String(COMPANY.foundedYear),
    vatID: COMPANY.vatId,
    areaServed: {
      '@type': 'Country',
      name: 'Germany',
    },
    address: {
      '@type': 'PostalAddress',
      streetAddress: COMPANY.address.street,
      postalCode: COMPANY.address.postalCode,
      addressLocality: COMPANY.address.city,
      addressCountry: COMPANY.address.countryCode,
    },
    description,
  };
}

export function buildWebSiteJsonLd(
  locale: Locale,
  name: string,
  description: string,
): WithContext<WebSite> {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name,
    description,
    url: absoluteUrl(locale, '/'),
    inLanguage: LOCALE_META[locale].htmlLang,
  };
}

export type FaqSchemaItem = {
  question: string;
  answer: string;
};

/**
 * Built from the exact same message objects rendered in the visible FAQ page
 * so structured data and visible answers never drift.
 */
export function buildFaqPageJsonLd(items: readonly FaqSchemaItem[]): WithContext<FAQPage> {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  };
}

export type BreadcrumbItem = {
  name: string;
  path: RoutePath;
};

export function buildBreadcrumbJsonLd(
  locale: Locale,
  items: readonly BreadcrumbItem[],
): WithContext<BreadcrumbList> {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: absoluteUrl(locale, item.path),
    })),
  };
}

/** Escapes `<` and Unicode line separators per Next.js JSON-LD security guidance. */
export function serializeJsonLd<T extends Thing>(data: WithContext<T>): string {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}
