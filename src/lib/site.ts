import {COMPANY} from '@/content/company';

import {SITE_URL} from './site-url';

/**
 * Technical site constants (resolved origin and site name).
 * Company identity and contact data live in `src/content/company.ts`.
 */
export const SITE = {
  name: COMPANY.name,
  url: SITE_URL,
} as const;
