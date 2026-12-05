import type {getTranslations} from 'next-intl/server';

import type {ComparisonRow} from '@/components/ComparisonTable';
import {COMPANY} from '@/content/company';

type ComparisonTranslator = Awaited<ReturnType<typeof getTranslations<'home.comparison.table'>>>;

/**
 * Shared builder for the 6-row direct-sale vs. open-market comparison table
 * rendered on both Home and `/why-huurbaken`.
 */
export function buildComparisonData(t: ComparisonTranslator): {
  caption: string;
  headers: {aspect: string; market: string; huurbaken: string};
  rows: readonly ComparisonRow[];
} {
  return {
    caption: t('caption'),
    headers: {
      aspect: t('headers.aspect'),
      market: t('headers.market'),
      huurbaken: t('headers.huurbaken', {name: COMPANY.name}),
    },
    rows: [
      {
        aspect: t('rows.cost.aspect'),
        market: t('rows.cost.market'),
        huurbaken: t('rows.cost.huurbaken', {
          commission: COMPANY.commission / 100,
          name: COMPANY.name,
        }),
      },
      {
        aspect: t('rows.time.aspect'),
        market: t('rows.time.market', {
          min: COMPANY.marketWeeks.min,
          max: COMPANY.marketWeeks.max,
        }),
        huurbaken: t('rows.time.huurbaken', {
          hours: COMPANY.offerHours,
          min: COMPANY.closingWeeks.min,
          max: COMPANY.closingWeeks.max,
        }),
      },
      {
        aspect: t('rows.viewings.aspect'),
        market: t('rows.viewings.market'),
        huurbaken: t('rows.viewings.huurbaken'),
      },
      {
        aspect: t('rows.certainty.aspect'),
        market: t('rows.certainty.market'),
        huurbaken: t('rows.certainty.huurbaken'),
      },
      {
        aspect: t('rows.privacy.aspect'),
        market: t('rows.privacy.market'),
        huurbaken: t('rows.privacy.huurbaken'),
      },
      {
        aspect: t('rows.tenants.aspect'),
        market: t('rows.tenants.market'),
        huurbaken: t('rows.tenants.huurbaken', {
          name: COMPANY.name,
          section: COMPANY.statutorySection,
        }),
      },
    ],
  };
}
