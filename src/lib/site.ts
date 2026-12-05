import {COMPANY} from '@/content/company';

/**
 * Technical site constants (canonical domain and site name).
 * Company identity and contact data live in `src/content/company.ts`.
 */
export const SITE = {
  name: COMPANY.name,
  url: 'https://huurbaken.nl',
} as const;
