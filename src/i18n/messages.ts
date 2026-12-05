import en from '../../messages/en.json';
import type {Locale} from './config';

/**
 * `messages/en.json` defines the key shape of every translation. Each loader is
 * typed as `Promise<Messages>`, so a locale that misses a key does not compile.
 */
export type Messages = typeof en;

/** Canonical English bundle, also used as the production message fallback. */
export const ENGLISH_MESSAGES = en;

export const MESSAGE_LOADERS: Record<Locale, () => Promise<Messages>> = {
  nl: () => import('../../messages/nl.json').then((module) => module.default),
  en: () => Promise.resolve(en),
  de: () => import('../../messages/de.json').then((module) => module.default),
  fr: () => import('../../messages/fr.json').then((module) => module.default),
  it: () => import('../../messages/it.json').then((module) => module.default),
  es: () => import('../../messages/es.json').then((module) => module.default),
};

/** Reads a dot-separated key out of the English bundle, for production fallbacks. */
export function readEnglishMessage(keyPath: string): string | undefined {
  let node: unknown = ENGLISH_MESSAGES;

  for (const segment of keyPath.split('.')) {
    if (typeof node !== 'object' || node === null) {
      return undefined;
    }
    node = (node as Record<string, unknown>)[segment];
  }

  return typeof node === 'string' ? node : undefined;
}
