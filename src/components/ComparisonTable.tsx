import {cn} from '@/lib/utils';

export type ComparisonRow = {
  aspect: string;
  market: string;
  huurbaken: string;
};

type ComparisonTableProps = {
  caption: string;
  headers: {
    aspect: string;
    market: string;
    huurbaken: string;
  };
  rows: readonly ComparisonRow[];
  className?: string;
};

/**
 * Semantic comparison table on md+ viewports; converts cleanly into labeled
 * stacked blocks on narrow viewports with zero horizontal scrolling.
 */
export function ComparisonTable({caption, headers, rows, className}: ComparisonTableProps) {
  return (
    <table className={cn('block w-full border-collapse text-left md:table', className)}>
      <caption className="sr-only">{caption}</caption>
      <thead className="sr-only md:not-sr-only md:table-header-group">
        <tr className="border-b border-stone">
          <th scope="col" className="py-4 pr-6 text-eyebrow font-medium text-ink-2 uppercase">
            {headers.aspect}
          </th>
          <th scope="col" className="py-4 pr-6 text-eyebrow font-medium text-ink-2 uppercase">
            {headers.market}
          </th>
          <th scope="col" className="py-4 text-eyebrow font-medium text-ink uppercase">
            {headers.huurbaken}
          </th>
        </tr>
      </thead>
      <tbody className="block md:table-row-group">
        {rows.map((row) => (
          <tr key={row.aspect} className="block border-b border-stone py-6 md:table-row md:py-0">
            <th
              scope="row"
              className="block pb-3 font-display text-heading font-normal break-words hyphens-auto text-ink md:table-cell md:w-1/4 md:py-5 md:pr-6 md:align-top md:font-sans md:text-body md:font-medium"
            >
              {row.aspect}
            </th>
            <td className="block pb-4 text-small break-words text-ink-2 md:table-cell md:w-[37.5%] md:py-5 md:pr-6 md:align-top md:text-body">
              <span aria-hidden className="mb-1 block text-eyebrow text-ink-2 uppercase md:hidden">
                {headers.market}
              </span>
              {row.market}
            </td>
            <td className="block text-small font-medium break-words text-ink md:table-cell md:w-[37.5%] md:py-5 md:align-top md:text-body">
              <span aria-hidden className="mb-1 block text-eyebrow text-ink-2 uppercase md:hidden">
                {headers.huurbaken}
              </span>
              {row.huurbaken}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
