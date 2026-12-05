import {createNavigation} from 'next-intl/navigation';

import {routing} from './routing';

/**
 * The only navigation APIs used by the app. Importing `next/link` or
 * `useRouter`/`usePathname`/`redirect`/`permanentRedirect` from `next/navigation`
 * is blocked by ESLint, because those drop the locale prefix.
 */
export const {Link, redirect, permanentRedirect, usePathname, useRouter, getPathname} =
  createNavigation(routing);
