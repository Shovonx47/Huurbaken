/**
 * i18n guard. Run with `npm run i18n:check` (tsx).
 *
 *   a. every locale in LOCALES has a messages file, and every messages file is a known locale
 *   b. every locale has exactly the key set of the reference locale (no missing, no extra keys)
 *   c. ICU parity: the same variables, the same rich-text tags, the same plural/select arguments
 *   d. no empty values
 *   e. no banned placeholder/fictional/demo/phase words or em dashes (U+2014)
 *   f. WARN when a non-reference value is identical to the reference one, unless allow-listed
 *
 * Exits non-zero on errors. Warnings never fail the build.
 */

import {readdirSync, readFileSync, statSync} from 'node:fs';
import {join} from 'node:path';

import {TYPE, parse, type MessageFormatElement} from '@formatjs/icu-messageformat-parser';

import {LOCALES, REFERENCE_LOCALE, type Locale} from '../src/i18n/config';

const MESSAGES_DIR = join(process.cwd(), 'messages');
const ALLOW_SAME_FILE = join(process.cwd(), 'scripts', 'i18n-allow-same.json');
const ALLOW_NUMBERS_FILE = join(process.cwd(), 'scripts', 'i18n-allow-numbers.json');

const BANNED_CONTENT_PATTERNS: readonly {label: string; pattern: RegExp}[] = [
  {label: 'fictional', pattern: /\bfictional\b/i},
  {label: 'fictief / fictieve', pattern: /\bfictie(?:f|ve)\b/i},
  {label: 'fiktiv', pattern: /\bfiktiv(?:e|en|er|es)?\b/i},
  {label: 'fictif / fictive', pattern: /\bficti(?:f|fs|ve|ves)\b/i},
  {label: 'fittizio / fittizia', pattern: /\bfittizi(?:o|a|e|i)\b/i},
  {label: 'ficticio / ficticia', pattern: /\bfictici(?:o|os|a|as)\b/i},
  {label: 'test data', pattern: /\btest[\s-]?data\b/i},
  {label: 'testdata / testgegevens', pattern: /\btest(?:data|gegevens)\b/i},
  {label: 'Testdaten', pattern: /\btest[\s-]?daten\b/i},
  {label: 'données de test', pattern: /\bdonn[eé]es\s+de\s+test\b/i},
  {label: 'dati di prova', pattern: /\bdati\s+di\s+prova\b/i},
  {label: 'datos de prueba', pattern: /\bdatos\s+de\s+prueba\b/i},
  {label: 'placeholder', pattern: /\bplaceholders?\b/i},
  {label: 'Platzhalter', pattern: /\bplatzhalter\b/i},
  {label: 'plaatsvervanger', pattern: /\bplaatsvervanger\b/i},
  {label: 'segnaposto', pattern: /\bsegnaposto\b/i},
  {label: 'marcador de posición', pattern: /\bmarcador(?:es)?\s+de\s+posici[oó]n\b/i},
  {label: 'demo', pattern: /\bdemos?\b/i},
  {label: 'lorem', pattern: /\blorem\b/i},
  {label: 'ipsum', pattern: /\bipsum\b/i},
  {label: 'Beispielstraße', pattern: /\bbeispielstra(?:ß|ss)e\b/i},
  {label: 'phase 1 / fase 1', pattern: /\b(?:phase|fase)\s*1\b/i},
  {
    label: 'next phases',
    pattern:
      /\b(?:next\s+phases|volgende\s+fases|n[aä]chsten\s+phasen|prochaines\s+phases|prossime\s+fasi|pr[oó]ximas\s+fases)\b/i,
  },
  {label: 'full site follows', pattern: /\bfull\s+site\s+follows\b/i},
  {label: 'seamless', pattern: /\bseamless(?:ly)?\b/i},
  {label: 'tailor / tailored', pattern: /\btailor(?:ed|ing|s)?\b/i},
  {label: 'journey', pattern: /\bjourneys?\b/i},
  {label: 'unlock', pattern: /\bunlock(?:ed|ing|s)?\b/i},
  {label: 'elevate', pattern: /\belevat(?:e|ed|es|ing)\b/i},
  {label: 'leverage', pattern: /\bleverag(?:e|ed|es|ing)\b/i},
  {label: 'hassle-free', pattern: /\bhassle[\s-]?free\b/i},
  {label: 'game-changing', pattern: /\bgame[\s-]?chang(?:ing|er)\b/i},
  {label: 'cutting-edge', pattern: /\bcutting[\s-]?edge\b/i},
  {label: 'whether you are', pattern: /\bwhether\s+you(?:'re|\s+are)\b/i},
];

type FlatMessages = Map<string, string>;

type Signature = {
  arguments: string[];
  tags: string[];
  select: string[];
  plural: string[];
};

const errors: string[] = [];
const warnings: string[] = [];

function readJson(file: string): unknown {
  return JSON.parse(readFileSync(file, 'utf8'));
}

function flatten(value: unknown, prefix = ''): FlatMessages {
  const flat: FlatMessages = new Map();

  if (typeof value !== 'object' || value === null) {
    return flat;
  }

  for (const [key, child] of Object.entries(value)) {
    const path = prefix ? `${prefix}.${key}` : key;

    if (typeof child === 'string') {
      flat.set(path, child);
    } else if (typeof child === 'object' && child !== null) {
      for (const [nestedKey, nestedValue] of flatten(child, path)) {
        flat.set(nestedKey, nestedValue);
      }
    } else {
      errors.push(`${path}: message must be a string, found ${typeof child}`);
    }
  }

  return flat;
}

/** Collects variables, tags and plural/select arguments, including nested ones. */
function collectSignature(elements: MessageFormatElement[], signature: Signature) {
  for (const element of elements) {
    switch (element.type) {
      case TYPE.argument:
      case TYPE.number:
      case TYPE.date:
      case TYPE.time:
        signature.arguments.push(element.value);
        break;

      case TYPE.select:
        signature.arguments.push(element.value);
        signature.select.push(`${element.value}=${Object.keys(element.options).sort().join('|')}`);
        collectSignature(
          Object.values(element.options).flatMap((option) => option.value),
          signature,
        );
        break;

      case TYPE.plural:
        signature.arguments.push(element.value);

        // Plural categories are language-specific (one/other, few, many…), so we
        // compare the argument and the required `other` case, not the case list.
        signature.plural.push(element.value);

        if (!('other' in element.options)) {
          errors.push(`plural "${element.value}" has no "other" case`);
        }

        collectSignature(
          Object.values(element.options).flatMap((option) => option.value),
          signature,
        );
        break;

      case TYPE.tag:
        signature.tags.push(element.value);
        collectSignature(element.children, signature);
        break;

      default:
        break;
    }
  }

  return signature;
}

function collectLiterals(elements: MessageFormatElement[]): string[] {
  const literals: string[] = [];

  for (const element of elements) {
    if (element.type === TYPE.literal) {
      literals.push(element.value);
    } else if (element.type === TYPE.select || element.type === TYPE.plural) {
      for (const option of Object.values(element.options)) {
        literals.push(...collectLiterals(option.value));
      }
    } else if (element.type === TYPE.tag) {
      literals.push(...collectLiterals(element.children));
    }
  }

  return literals;
}

const ALLOWED_LEGAL_NAME_KEYS = new Set([
  'legalNotice.sections.company.body',
  'privacy.sections.controller.body',
  'emails.footerLegal',
]);

function walkFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const stat = statSync(full);
    if (stat.isDirectory()) {
      results.push(...walkFiles(full));
    } else if (/\.(?:ts|tsx|js|mjs|json|md)$/i.test(entry)) {
      results.push(full);
    }
  }
  return results;
}

function scanTreeForEntityNames() {
  for (const root of ['src', 'messages', 'docs', 'scripts']) {
    const dir = join(process.cwd(), root);
    for (const file of walkFiles(dir)) {
      if (file.replace(/\\/g, '/').endsWith('scripts/check-i18n.ts')) continue;
      const content = readFileSync(file, 'utf8');
      if (/\bB\.\s?V\./.test(content)) {
        errors.push(`Forbidden "B.V." reference found in ${file}`);
      }
      // The German legal form belongs to company.ts and documentation, never to message copy.
      const isCompanySource = file.replace(/\\/g, '/').endsWith('src/content/company.ts');
      if (!isCompanySource && file.includes(`${join('messages', '')}`) && /\bGmbH\b/.test(content)) {
        errors.push(`Forbidden "GmbH" reference found in ${file}; use {legalName}`);
      }
    }
  }
}

function signatureOf(
  message: string,
  path: string,
  key: string,
): {signature: Signature; literals: string[]} | undefined {
  try {
    const ast = parse(message);
    const signature = collectSignature(ast, {
      arguments: [],
      tags: [],
      select: [],
      plural: [],
    });

    if (signature.arguments.includes('legalName') && !ALLOWED_LEGAL_NAME_KEYS.has(key)) {
      errors.push(
        `${path}: "{legalName}" is restricted to legalNotice, privacy controller, and email footers`,
      );
    }

    return {
      signature: {
        arguments: [...signature.arguments].sort(),
        tags: [...signature.tags].sort(),
        select: [...signature.select].sort(),
        plural: [...signature.plural].sort(),
      },
      literals: collectLiterals(ast),
    };
  } catch (error) {
    errors.push(`${path}: malformed ICU message: ${(error as Error).message}`);
    return undefined;
  }
}

function checkContentRules(
  locale: Locale,
  key: string,
  value: string,
  literals: readonly string[],
  allowNumbers: Set<string>,
) {
  if (value.includes('\u2014')) {
    errors.push(`${locale}: "${key}" contains an em dash (U+2014)`);
  }

  for (const {label, pattern} of BANNED_CONTENT_PATTERNS) {
    if (pattern.test(value)) {
      errors.push(`${locale}: "${key}" contains banned term (${label})`);
    }
  }

  // Enforce the German entity/legal migration: reject the Dutch company and law references.
  const staleDutchPatterns: readonly {label: string; pattern: RegExp}[] = [
    {label: 'Dutch legal entity B.V.', pattern: /\bB\.\s?V\./i},
    {label: 'KvK register', pattern: /\bKvK\b/},
    {label: 'BTW / btw tax', pattern: /\bbtw\b/i},
    {label: 'AVG privacy law', pattern: /\bAVG\b/},
    {label: 'Autoriteit Persoonsgegevens', pattern: /Autoriteit\s+Persoonsgegevens/i},
    {label: 'Dutch Civil Code BW', pattern: /\bBW\b/},
    {label: 'koop breekt geen huur', pattern: /koop\s+breekt\s+geen\s+huur/i},
    {label: '+31 phone prefix', pattern: /\+31\b/},
    {label: 'huurbaken.nl domain', pattern: /\bhuurbaken\.nl\b/i},
    {label: 'Amsterdam reference', pattern: /\b(?:Amsterdam|Amsterdamse)\b/},
    {label: 'Randstad reference', pattern: /\bRandstad\b/},
    {label: 'Netherlands as company location', pattern: /\b(?:Nederland|Netherlands|Pays-Bas|Paesi Bassi|Países Bajos|Niederlande)\b/i},
    {label: 'Dutch-law article 7:226', pattern: /\b7:226\b/},
  ];
  for (const {label, pattern} of staleDutchPatterns) {
    if (pattern.test(value)) {
      errors.push(`${locale}: "${key}" contains outdated Dutch reference (${label})`);
    }
  }

  // German statute citations carry non-breaking spaces after § and before the code.
  for (const {code} of [{code: 'BGB'}, {code: 'DDG'}, {code: 'UStG'}, {code: 'MStV'}, {code: 'TDDDG'}]) {
    const loose = new RegExp(`§[\\s\u00a0][^§\\n]{0,12}?${code}`, 'g');
    for (const match of value.matchAll(loose)) {
      if (!match[0].includes('\u00a0')) {
        errors.push(
          `${locale}: "${key}" cites ${code} without non-breaking spaces ("§\\u00a0<nr>\\u00a0${code}")`,
        );
      }
    }
  }

  // Fail if "GmbH" is typed into message copy; it must arrive through {legalName}.
  if (/\bGmbH\b/.test(value)) {
    errors.push(`${locale}: "${key}" types "GmbH"; use {legalName} from company.ts`);
  }

  // Fail on hardcoded digits or unformatted % / currency literals unless allow-listed.
  if (!allowNumbers.has(key)) {
    for (const text of literals) {
      if (/\d/.test(text)) {
        errors.push(
          `${locale}: "${key}" contains hardcoded digit(s) (${JSON.stringify(text)}); pass via ICU variable + formatter or allow-list in scripts/i18n-allow-numbers.json`,
        );
        break;
      }
      if (/[€$]|(?:^|[^%])%(?!s)/.test(text)) {
        errors.push(
          `${locale}: "${key}" contains unformatted % or currency literal (${JSON.stringify(text)}); format via Intl`,
        );
        break;
      }
    }
  }
}

function describe(signature: Signature) {
  return [
    `vars[${signature.arguments.join(',')}]`,
    `tags[${signature.tags.join(',')}]`,
    `select[${signature.select.join(',')}]`,
    `plural[${signature.plural.join(',')}]`,
  ].join(' ');
}

function main() {
  const files = readdirSync(MESSAGES_DIR)
    .filter((file) => file.endsWith('.json'))
    .map((file) => file.replace(/\.json$/, ''));

  // (a) one messages file per locale, and no messages file without a locale.
  for (const locale of LOCALES) {
    if (!files.includes(locale)) {
      errors.push(`messages/${locale}.json is missing for locale "${locale}"`);
    }
  }

  for (const file of files) {
    if (!LOCALES.includes(file as Locale)) {
      errors.push(`messages/${file}.json does not belong to any locale in LOCALES`);
    }
  }

  if (errors.length > 0) {
    report();
    return;
  }

  const allowSame = new Set<string>(readJson(ALLOW_SAME_FILE) as string[]);
  const allowNumbers = new Set<string>(readJson(ALLOW_NUMBERS_FILE) as string[]);
  const bundles = new Map<Locale, FlatMessages>();

  for (const locale of LOCALES) {
    bundles.set(locale, flatten(readJson(join(MESSAGES_DIR, `${locale}.json`))));
  }

  const reference = bundles.get(REFERENCE_LOCALE);

  if (!reference) {
    errors.push(`reference locale "${REFERENCE_LOCALE}" has no bundle`);
    report();
    return;
  }

  const referenceSignatures = new Map<string, Signature>();

  // (d) empty values and (e) content rules in the reference bundle, plus its ICU signatures.
  for (const [key, value] of reference) {
    if (value.trim() === '') {
      errors.push(`${REFERENCE_LOCALE}: "${key}" is empty`);
    }

    const parsed = signatureOf(value, `${REFERENCE_LOCALE}: "${key}"`, key);

    checkContentRules(REFERENCE_LOCALE, key, value, parsed?.literals ?? [value], allowNumbers);

    if (parsed) {
      referenceSignatures.set(key, parsed.signature);
    }
  }

  for (const locale of LOCALES) {
    if (locale === REFERENCE_LOCALE) {
      continue;
    }

    const bundle = bundles.get(locale);

    if (!bundle) {
      continue;
    }

    // (b) identical key sets.
    for (const key of reference.keys()) {
      if (!bundle.has(key)) {
        errors.push(`messages/${locale}.json is missing "${key}"`);
      }
    }

    for (const key of bundle.keys()) {
      if (!reference.has(key)) {
        errors.push(`messages/${locale}.json has extra key "${key}"`);
      }
    }

    for (const [key, value] of bundle) {
      if (value.trim() === '') {
        errors.push(`${locale}: "${key}" is empty`);
      }

      // (c) ICU parity.
      const parsed = signatureOf(value, `${locale}: "${key}"`, key);
      checkContentRules(locale, key, value, parsed?.literals ?? [value], allowNumbers);
      const signature = parsed?.signature;
      const expected = referenceSignatures.get(key);

      if (signature && expected && describe(signature) !== describe(expected)) {
        errors.push(
          `${locale}: "${key}" differs from ${REFERENCE_LOCALE}\n    expected ${describe(expected)}\n    found    ${describe(signature)}`,
        );
      }

      // (f) untranslated values.
      const referenceValue = reference.get(key);

      if (typeof referenceValue === 'string' && value === referenceValue && !allowSame.has(key)) {
        warnings.push(
          `${locale}: "${key}" is identical to ${REFERENCE_LOCALE}: translate it or allow-list it in scripts/i18n-allow-same.json`,
        );
      }
    }
  }

  console.log(
    `i18n:check: ${LOCALES.length} locales x ${reference.size} keys, reference messages/${REFERENCE_LOCALE}.json`,
  );

  scanTreeForEntityNames();
  report();
}

function report() {
  for (const warning of warnings) {
    console.warn(`  warn  ${warning}`);
  }

  for (const error of errors) {
    console.error(`  error ${error}`);
  }

  if (errors.length > 0) {
    console.error(`\ni18n:check failed with ${errors.length} error(s).`);
    process.exitCode = 1;
    return;
  }

  console.log(`i18n:check passed with ${warnings.length} warning(s).`);
}

main();
