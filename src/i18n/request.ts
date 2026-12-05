import * as rootParams from 'next/root-params';
import {notFound} from 'next/navigation';
import {hasLocale} from 'next-intl';
import {getRequestConfig} from 'next-intl/server';

import {FORMATS, TIME_ZONE} from './config';
import {MESSAGE_LOADERS, readEnglishMessage} from './messages';
import {routing} from './routing';

const isProduction = process.env.NODE_ENV === 'production';

/**
 * Request configuration: resolves and validates the locale, loads its messages
 * and installs the time zone and format presets from config.ts.
 *
 * Error policy: outside production a broken message throws immediately, so
 * development and CI never render a silently degraded page. In production the
 * English string for that key is used and the error is logged.
 */
export default getRequestConfig(async ({locale}) => {
  const candidate = locale ?? (await rootParams.locale());

  if (!hasLocale(routing.locales, candidate)) {
    notFound();
  }

  const messages = await MESSAGE_LOADERS[candidate]();

  return {
    locale: candidate,
    messages,
    timeZone: TIME_ZONE,
    formats: FORMATS,
    onError(error) {
      if (!isProduction) {
        throw error;
      }

      console.error(`[i18n] ${error.code}: ${error.message}`);
    },
    getMessageFallback({namespace, key}) {
      const keyPath = namespace ? `${namespace}.${key}` : key;

      if (isProduction) {
        console.error(`[i18n] Missing message "${keyPath}"; rendering the English string.`);
      }

      return readEnglishMessage(keyPath) ?? keyPath;
    },
  };
});
