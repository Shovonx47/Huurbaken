'use client';

import {useLocale} from 'next-intl';
import type {ComponentProps, MouseEvent} from 'react';

import type {Locale} from '@/i18n/config';
import {RawLink, usePathname, useRawRouter} from '@/i18n/raw-navigation';
import {routePathToKey, useMotion} from '@/motion/MotionProvider';

type RawLinkProps = ComponentProps<typeof RawLink>;
type RawRouter = ReturnType<typeof useRawRouter>;

function resolveHrefPath(href: RawLinkProps['href']): string | null {
  if (typeof href === 'string') return href;
  if (href && typeof href === 'object' && 'pathname' in href && typeof href.pathname === 'string') {
    return href.pathname;
  }
  return null;
}

function isModifiedClick(event: MouseEvent<HTMLAnchorElement>): boolean {
  return event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0;
}

function isSamePageOnlyHashOrQuery(currentPathname: string, hrefPath: string): boolean {
  const [targetBase] = hrefPath.split('#');
  const [targetClean] = targetBase.split('?');
  return targetClean === currentPathname || (hrefPath.startsWith('#') && hrefPath.length > 0);
}

/**
 * Transition-aware `<Link>` wrapping next-intl's localized router so every
 * internal route change uses the architectural skyline wipe without bypassing i18n.
 */
export function Link({onClick, target, locale, href, ...props}: RawLinkProps) {
  const rawRouter = useRawRouter();
  const currentPathname = usePathname();
  const currentLocale = useLocale() as Locale;
  const {navigateWithTransition} = useMotion();

  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event);

    if (event.defaultPrevented || isModifiedClick(event) || (target && target !== '_self')) {
      return;
    }

    const hrefPath = resolveHrefPath(href);
    if (!hrefPath) return;

    if (
      hrefPath.startsWith('http://') ||
      hrefPath.startsWith('https://') ||
      hrefPath.startsWith('mailto:') ||
      hrefPath.startsWith('tel:')
    ) {
      return;
    }

    const isLocaleChange = Boolean(locale && locale !== currentLocale);
    if (!isLocaleChange && isSamePageOnlyHashOrQuery(currentPathname, hrefPath)) {
      return;
    }

    event.preventDefault();
    const targetPath = hrefPath.split('?')[0].split('#')[0] || '/';
    navigateWithTransition({
      routeKey: routePathToKey(targetPath),
      targetPath,
      isLanguageSwitch: isLocaleChange,
      perform: () => {
        rawRouter.push(
          href as Parameters<RawRouter['push']>[0],
          locale ? ({locale} as Parameters<RawRouter['push']>[1]) : undefined,
        );
      },
    });
  };

  return <RawLink href={href} locale={locale} target={target} onClick={handleClick} {...props} />;
}

/**
 * Transition-aware router preserving full `next-intl` navigation APIs (`push`, `replace`).
 */
export function useRouter(): RawRouter {
  const rawRouter = useRawRouter();
  const currentPathname = usePathname();
  const currentLocale = useLocale() as Locale;
  const {navigateWithTransition} = useMotion();

  return {
    ...rawRouter,
    push(href, options) {
      const hrefPath = resolveHrefPath(href as RawLinkProps['href']);
      const nextLocale = (options as {locale?: Locale} | undefined)?.locale;
      const isLocaleChange = Boolean(nextLocale && nextLocale !== currentLocale);

      if (!hrefPath || (!isLocaleChange && isSamePageOnlyHashOrQuery(currentPathname, hrefPath))) {
        rawRouter.push(href, options);
        return;
      }

      const targetPath = hrefPath.split('?')[0].split('#')[0] || '/';
      navigateWithTransition({
        routeKey: routePathToKey(targetPath),
        targetPath,
        isLanguageSwitch: isLocaleChange,
        perform: () => rawRouter.push(href, options),
      });
    },
    replace(href, options) {
      const hrefPath = resolveHrefPath(href as RawLinkProps['href']);
      const nextLocale = (options as {locale?: Locale} | undefined)?.locale;
      const isLocaleChange = Boolean(nextLocale && nextLocale !== currentLocale);

      if (!hrefPath || (!isLocaleChange && isSamePageOnlyHashOrQuery(currentPathname, hrefPath))) {
        rawRouter.replace(href, options);
        return;
      }

      const targetPath = hrefPath.split('?')[0].split('#')[0] || '/';
      navigateWithTransition({
        routeKey: routePathToKey(targetPath),
        targetPath,
        isLanguageSwitch: isLocaleChange,
        perform: () => rawRouter.replace(href, options),
      });
    },
  };
}
