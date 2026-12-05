import createMiddleware from 'next-intl/middleware';

import {routing} from '@/i18n/routing';

/**
 * Locale negotiation and redirects for every page.
 *
 * Visiting `/` resolves the locale from the NEXT_LOCALE cookie first, then from
 * the browser's Accept-Language header, and finally falls back to the default
 * locale in config.ts. All locale prefixes are applied here, so the rest of the
 * app never sees an unprefixed route.
 *
 * `proxy.ts` was called `middleware.ts` before Next.js 16.
 */
const proxy = createMiddleware(routing);

export default proxy;

export const config = {
  // Everything except /api, /trpc, /_next, /_vercel and files with an extension.
  matcher: '/((?!api|trpc|_next|_vercel|.*\\..*).*)',
};
