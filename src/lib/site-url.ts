/**
 * Single source of the site's absolute origin.
 *
 * Order of precedence:
 * 1. NEXT_PUBLIC_SITE_URL (set on Vercel to the production domain)
 * 2. VERCEL_PROJECT_PRODUCTION_URL (stable production hostname, no scheme)
 * 3. VERCEL_URL (deployment hostname, no scheme)
 * 4. http://localhost:3000 for local development
 *
 * Only server code (metadata, sitemap, robots, JSON-LD, emails) imports this.
 */
const LOCAL_FALLBACK = 'http://localhost:3000';

function normalizeOrigin(value: string | undefined): string | null {
  const raw = value?.trim();
  if (!raw) return null;

  const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(raw) ? raw : `https://${raw}`;

  try {
    const url = new URL(withScheme);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
    return url.origin;
  } catch {
    return null;
  }
}

export function getSiteUrl(): string {
  return (
    normalizeOrigin(process.env.NEXT_PUBLIC_SITE_URL) ??
    normalizeOrigin(process.env.VERCEL_PROJECT_PRODUCTION_URL) ??
    normalizeOrigin(process.env.VERCEL_URL) ??
    LOCAL_FALLBACK
  );
}

export const SITE_URL = getSiteUrl();
