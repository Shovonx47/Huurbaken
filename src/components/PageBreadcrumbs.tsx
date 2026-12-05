import {getTranslations} from 'next-intl/server';

import {Breadcrumbs} from '@/components/Breadcrumbs';
import {JsonLd} from '@/components/JsonLd';
import {ROUTES, type Locale, type RoutePath} from '@/i18n/config';
import {buildBreadcrumbJsonLd} from '@/lib/jsonld';

type PageBreadcrumbsProps = {
  locale: Locale;
  currentLabel: string;
  currentPath: RoutePath;
};

/**
 * Renders both the visible breadcrumb trail and its synchronized JSON-LD
 * BreadcrumbList for inner pages.
 */
export async function PageBreadcrumbs({locale, currentLabel, currentPath}: PageBreadcrumbsProps) {
  const tCommon = await getTranslations({locale, namespace: 'common'});
  const homeLabel = tCommon('homeCrumb');

  return (
    <>
      <JsonLd
        data={buildBreadcrumbJsonLd(locale, [
          {name: homeLabel, path: ROUTES.home},
          {name: currentLabel, path: currentPath},
        ])}
      />
      <Breadcrumbs
        ariaLabel={tCommon('breadcrumbsLabel')}
        homeLabel={homeLabel}
        currentLabel={currentLabel}
      />
    </>
  );
}
