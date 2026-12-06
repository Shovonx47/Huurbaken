import {ChevronRight} from 'lucide-react';

import {ROUTES, type RoutePath} from '@/i18n/config';
import {Link} from '@/i18n/navigation';

type BreadcrumbsProps = {
  ariaLabel: string;
  homeLabel: string;
  currentLabel: string;
  homeHref?: RoutePath;
};

/** Compact inner-page breadcrumb trail matching the JSON-LD BreadcrumbList. */
export function Breadcrumbs({
  ariaLabel,
  homeLabel,
  currentLabel,
  homeHref = ROUTES.home,
}: BreadcrumbsProps) {
  return (
    <nav aria-label={ariaLabel} className="text-small text-muted">
      <ol className="flex flex-wrap items-center gap-2">
        <li>
          <Link
            href={homeHref}
            className="transition-colors duration-150 ease-brand hover:text-ink"
          >
            {homeLabel}
          </Link>
        </li>
        <li aria-hidden>
          <ChevronRight className="size-3.5 text-stone" />
        </li>
        <li aria-current="page" className="min-w-0 break-words text-ink-2">
          {currentLabel}
        </li>
      </ol>
    </nav>
  );
}
