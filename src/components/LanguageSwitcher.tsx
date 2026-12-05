'use client';

import {Menu} from '@base-ui/react/menu';
import {Check} from 'lucide-react';
import {useLocale, useTranslations} from 'next-intl';

import {buttonVariants} from '@/components/Button';
import {LocaleFlag} from '@/components/LocaleFlag';
import {LOCALES, LOCALE_META, type Locale} from '@/i18n/config';
import {usePathname, useRouter} from '@/i18n/navigation';
import {cn} from '@/lib/utils';

type LanguageSwitcherProps = {
  /** `menu` is the header dropdown; `list` is the visible list in the mobile menu. */
  variant?: 'menu' | 'list';
  className?: string;
  onSelect?: () => void;
};

/**
 * The only place in the app that changes language. Items come from LOCALES and
 * LOCALE_META, so a new language needs no change here. The switch keeps the
 * current path, query string and hash.
 */
export function LanguageSwitcher({variant = 'menu', className, onSelect}: LanguageSwitcherProps) {
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const t = useTranslations('common');

  function selectLocale(nextLocale: Locale) {
    if (nextLocale !== locale) {
      // `query` also takes a raw string, which is how the current search params
      // and hash travel with the locale change instead of being dropped.
      const preserved = `${window.location.search.slice(1)}${window.location.hash}`;
      router.replace({pathname, query: preserved || undefined}, {locale: nextLocale});
    }

    onSelect?.();
  }

  if (variant === 'list') {
    return (
      <div className={cn('w-full', className)}>
        <p className="text-eyebrow text-muted uppercase">{t('languageLabel')}</p>
        <ul className="mt-3 grid grid-cols-1 gap-2 min-[420px]:grid-cols-2">
          {LOCALES.map((item) => (
            <li key={item}>
              <button
                type="button"
                onClick={() => selectLocale(item)}
                aria-current={item === locale ? 'true' : undefined}
                className={cn(
                  'flex w-full items-center justify-between gap-2 rounded-sm border px-3 py-2 text-left text-small transition-colors duration-150 ease-brand',
                  item === locale
                    ? 'border-ink bg-paper-2 font-medium text-ink'
                    : 'border-stone text-ink hover:border-ink',
                )}
              >
                <span className="flex items-center gap-2.5">
                  <LocaleFlag locale={item} />
                  <span>{LOCALE_META[item].nativeName}</span>
                </span>
                {item === locale ? <Check aria-hidden className="size-4 shrink-0" /> : null}
              </button>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  return (
    <Menu.Root>
      <Menu.Trigger
        className={cn(buttonVariants({variant: 'ghost', size: 'sm'}), 'gap-2', className)}
      >
        <span className="sr-only">{t('languageLabel')}</span>
        <LocaleFlag locale={locale} />
        <span className="text-eyebrow uppercase">{locale.toUpperCase()}</span>
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner sideOffset={8} align="end" className="z-60">
          <Menu.Popup className="min-w-56 origin-top-right rounded-sm border border-stone bg-paper p-1 text-ink transition-[transform,opacity] duration-200 ease-brand data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0">
            {LOCALES.map((item) => (
              <Menu.Item
                key={item}
                onClick={() => selectLocale(item)}
                aria-current={item === locale ? 'true' : undefined}
                className="flex cursor-default items-center justify-between gap-3 rounded-xs px-3 py-2 outline-none select-none data-highlighted:bg-paper-2"
              >
                <span className="flex items-center gap-3">
                  <LocaleFlag locale={item} />
                  <span className="flex flex-col">
                    <span className="text-small font-medium">{LOCALE_META[item].nativeName}</span>
                    <span className="text-[0.6875rem] tracking-wide text-ink-2 uppercase">
                      {LOCALE_META[item].englishName}
                    </span>
                  </span>
                </span>
                {item === locale ? <Check aria-hidden className="size-4 shrink-0" /> : null}
              </Menu.Item>
            ))}
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}
