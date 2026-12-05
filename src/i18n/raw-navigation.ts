import {createNavigation} from 'next-intl/navigation';

import {routing} from './routing';

/**
 * Raw locale-aware navigation primitives from `next-intl`.
 * Application code must import from `@/i18n/navigation`, which wraps `Link`
 * and `useRouter` with the transition coordinator.
 */
export const {
  Link: RawLink,
  redirect,
  permanentRedirect,
  usePathname,
  useRouter: useRawRouter,
  getPathname,
} = createNavigation(routing);
