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

import {readdirSync, readFileSync} from 'node:fs';
import {join} from 'node:path';

import {TYPE, parse, type MessageFormatElement} from '@formatjs/icu-messageformat-parser';

import {LOCALES, REFERENCE_LOCALE, type Locale} from '../src/i18n/config';

const MESSAGES_DIR = join(process.cwd(), 'messages');
const ALLOW_SAME_FILE = join(process.cwd(), 'scripts', 'i18n-allow-same.json');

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

function signatureOf(message: string, path: string): Signature | undefined {
  try {
    const ast = parse(message);
    const signature = collectSignature(ast, {
      arguments: [],
      tags: [],
      select: [],
      plural: [],
    });

    return {
      arguments: [...signature.arguments].sort(),
      tags: [...signature.tags].sort(),
      select: [...signature.select].sort(),
      plural: [...signature.plural].sort(),
    };
  } catch (error) {
    errors.push(`${path}: malformed ICU message: ${(error as Error).message}`);
    return undefined;
  }
}

function checkContentRules(locale: Locale, key: string, value: string) {
  if (value.includes('\u2014')) {
    errors.push(`${locale}: "${key}" contains an em dash (U+2014)`);
  }

  for (const {label, pattern} of BANNED_CONTENT_PATTERNS) {
    if (pattern.test(value)) {
      errors.push(`${locale}: "${key}" contains banned term (${label})`);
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

    checkContentRules(REFERENCE_LOCALE, key, value);

    const signature = signatureOf(value, `${REFERENCE_LOCALE}: "${key}"`);

    if (signature) {
      referenceSignatures.set(key, signature);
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

      checkContentRules(locale, key, value);

      // (c) ICU parity.
      const signature = signatureOf(value, `${locale}: "${key}"`);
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
