/**
 * Reports the rendered length of every page title and meta description in all
 * six locales, and flags duplicates. Titles are measured after the
 * `titleTemplate` suffix is applied; descriptions after ICU variables are
 * expanded with the company facts.
 *
 * Usage: npm run seo:check
 */
import fs from 'node:fs';
import path from 'node:path';

import {COMPANY} from '../src/content/company';
import {LOCALES, type Locale} from '../src/i18n/config';

const TITLE_LIMIT = 60;
const DESCRIPTION_LIMIT = 160;

type Messages = Record<string, unknown>;

const PAGES = [
  {route: '/', namespace: 'common.meta', keys: ['defaultTitle', 'defaultDescription']},
  {route: '/how-it-works', namespace: 'howItWorks.meta'},
  {route: '/why-huurbaken', namespace: 'whyHuurbaken.meta'},
  {route: '/faq', namespace: 'faq.meta'},
  {route: '/about', namespace: 'about.meta'},
  {route: '/get-an-offer', namespace: 'getAnOffer.meta'},
  {route: '/privacy', namespace: 'privacy.meta'},
  {route: '/legal-notice', namespace: 'legalNotice.meta'},
  {route: '/thank-you', namespace: 'thankYou.meta'},
  {route: '/styleguide', namespace: 'styleguide', keys: ['title', 'intro']},
] as const;

const VARS: Record<string, string> = {
  name: COMPANY.name,
  min: String(COMPANY.closingWeeks.min),
  max: String(COMPANY.closingWeeks.max),
  commission: `${COMPANY.commission}%`,
  section: COMPANY.statutorySection,
  year: String(COMPANY.foundedYear),
  units: new Intl.NumberFormat('en').format(COMPANY.unitsAcquired),
  hours: String(COMPANY.offerHours),
  phone: COMPANY.phone,
};

function readMessages(locale: Locale): Messages {
  return JSON.parse(fs.readFileSync(path.join('messages', `${locale}.json`), 'utf8')) as Messages;
}

function readKey(messages: Messages, key: string): string {
  let node: unknown = messages;

  for (const part of key.split('.')) {
    if (typeof node !== 'object' || node === null) return '';
    node = (node as Record<string, unknown>)[part];
  }

  return typeof node === 'string' ? node : '';
}

/** Expands `{value}` and `{value, number}` plus `{value, number, percent}`. */
function render(template: string): string {
  return template.replace(/\{(\w+)(?:,[^}]*)?\}/g, (_match, key: string) => VARS[key] ?? key);
}

type Row = {
  locale: Locale;
  route: string;
  title: string;
  description: string;
  titleLength: number;
  descriptionLength: number;
  problems: string[];
};

const rows: Row[] = [];

for (const locale of LOCALES) {
  const messages = readMessages(locale);
  const template = readKey(messages, 'common.meta.titleTemplate');

  for (const page of PAGES) {
    const keys = 'keys' in page ? page.keys : ['title', 'description'];
    const titleTemplate = readKey(messages, `${page.namespace}.${keys[0]}`);
    const descriptionTemplate = readKey(messages, `${page.namespace}.${keys[1]}`);

    const title = page.route === '/' ? render(titleTemplate) : template.replace('%s', render(titleTemplate));
    const description = render(descriptionTemplate);

    const problems: string[] = [];
    if (title.length > TITLE_LIMIT) problems.push(`title ${title.length} > ${TITLE_LIMIT}`);
    if (description.length > DESCRIPTION_LIMIT) {
      problems.push(`description ${description.length} > ${DESCRIPTION_LIMIT}`);
    }

    rows.push({
      locale,
      route: page.route,
      title,
      description,
      titleLength: title.length,
      descriptionLength: description.length,
      problems,
    });
  }
}

// Duplicates within a locale (two pages that would compete in search results).
for (const locale of LOCALES) {
  const localeRows = rows.filter((row) => row.locale === locale);
  for (const field of ['title', 'description'] as const) {
    const seen = new Map<string, string>();
    for (const row of localeRows) {
      const value = row[field];
      const previous = seen.get(value);
      if (previous) {
        row.problems.push(`${field} duplicates ${previous}`);
      } else {
        seen.set(value, row.route);
      }
    }
  }
}

const width = Math.max(...rows.map((row) => row.route.length));
console.log('locale  route'.padEnd(width + 9) + '  title  desc  notes');
for (const row of rows) {
  console.log(
    `${row.locale.padEnd(6)}  ${row.route.padEnd(width)}  ${String(row.titleLength).padStart(5)}  ${String(
      row.descriptionLength,
    ).padStart(4)}  ${row.problems.join('; ') || 'ok'}`,
  );
}

const problems = rows.flatMap((row) => row.problems.map((problem) => `${row.locale} ${row.route}: ${problem}`));

if (problems.length > 0) {
  console.log(`\n${problems.length} problem(s):`);
  for (const problem of problems) console.log(`- ${problem}`);
  process.exitCode = 1;
} else {
  console.log('\nAll titles and descriptions are unique, within the limits, and readable.');
}
