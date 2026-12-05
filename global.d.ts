/// <reference types="next/image-types/global" />

import type {FORMATS, Locale} from '@/i18n/config';
import type {Messages} from '@/i18n/messages';

declare module 'next-intl' {
  interface AppConfig {
    Locale: Locale;
    Messages: Messages;
    Formats: typeof FORMATS;
  }
}
