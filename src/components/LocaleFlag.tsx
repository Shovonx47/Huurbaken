import type {ReactNode} from 'react';

import type {Locale} from '@/i18n/config';
import {cn} from '@/lib/utils';

type FlagConfig = Record<Locale, ReactNode>;

const FLAG_ARTWORK: FlagConfig = {
  nl: (
    <>
      <rect width="20" height="4.67" y="0" fill="#AE1C28" />
      <rect width="20" height="4.67" y="4.67" fill="#FFFFFF" />
      <rect width="20" height="4.67" y="9.33" fill="#21468B" />
    </>
  ),
  en: (
    <>
      <rect width="20" height="14" fill="#012169" />
      <path d="M0 0L20 14M20 0L0 14" stroke="#FFFFFF" strokeWidth="2.8" />
      <path d="M0 0L20 14M20 0L0 14" stroke="#C8102E" strokeWidth="1.4" />
      <path d="M10 0V14M0 7H20" stroke="#FFFFFF" strokeWidth="4.4" />
      <path d="M10 0V14M0 7H20" stroke="#C8102E" strokeWidth="2.6" />
    </>
  ),
  de: (
    <>
      <rect width="20" height="4.67" y="0" fill="#111111" />
      <rect width="20" height="4.67" y="4.67" fill="#DD0000" />
      <rect width="20" height="4.67" y="9.33" fill="#FFCE00" />
    </>
  ),
  fr: (
    <>
      <rect width="6.67" height="14" x="0" fill="#002395" />
      <rect width="6.67" height="14" x="6.67" fill="#FFFFFF" />
      <rect width="6.67" height="14" x="13.33" fill="#ED2939" />
    </>
  ),
  it: (
    <>
      <rect width="6.67" height="14" x="0" fill="#009246" />
      <rect width="6.67" height="14" x="6.67" fill="#FFFFFF" />
      <rect width="6.67" height="14" x="13.33" fill="#CE2B37" />
    </>
  ),
  es: (
    <>
      <rect width="20" height="3.5" y="0" fill="#AA151B" />
      <rect width="20" height="7" y="3.5" fill="#F1BF00" />
      <rect width="20" height="3.5" y="10.5" fill="#AA151B" />
      <rect width="2.2" height="3.2" x="4.6" y="5.4" rx="0.5" fill="#AA151B" />
    </>
  ),
};

type LocaleFlagProps = {
  locale: Locale;
  className?: string;
};

/**
 * Crisp inline vector flag keyed strictly by `Locale` so flags render identically
 * across operating systems (unlike Unicode regional indicator emoji on Windows).
 */
export function LocaleFlag({locale, className}: LocaleFlagProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 14"
      className={cn(
        'h-3.5 w-5 shrink-0 overflow-hidden rounded-[2px] ring-1 ring-stone/80',
        className,
      )}
    >
      {FLAG_ARTWORK[locale]}
    </svg>
  );
}
