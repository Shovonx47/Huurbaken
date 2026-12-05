import createMiddleware from 'next-intl/middleware';
import {NextResponse, type NextRequest} from 'next/server';

import {LOCALES} from '@/i18n/config';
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
const handleI18nRouting = createMiddleware(routing);

const LOOKS_LIKE_A_LOCALE = /^[a-z]{2}(-[a-z]{2})?$/i;

export default function proxy(request: NextRequest) {
  const segments = request.nextUrl.pathname.split('/').filter(Boolean);
  const firstSegment = segments[0];

  // `/xx/...` for an unsupported language: rewrite into the default locale so
  // the localized 404 page answers with a real 404 status instead of a redirect
  // to `/nl/xx/...`.
  if (
    firstSegment &&
    LOOKS_LIKE_A_LOCALE.test(firstSegment) &&
    !(LOCALES as readonly string[]).includes(firstSegment.toLowerCase())
  ) {
    const url = request.nextUrl.clone();
    url.pathname = `/${routing.defaultLocale}/${segments.join('/')}`;
    return NextResponse.rewrite(url);
  }

  return handleI18nRouting(request);
}

export const config = {
  // Everything except /api, /trpc, /_next, /_vercel and files with an extension.
  matcher: '/((?!api|trpc|_next|_vercel|.*\\..*).*)',
};
