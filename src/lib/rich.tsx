import type {ReactNode} from 'react';

/**
 * Shared rich-text tag renderers for `next-intl` translations containing inline
 * Fraunces italic emphasis (`<em>...</em>`).
 */
export const RICH_TEXT = {
  em: (chunks: ReactNode) => <em className="font-normal italic">{chunks}</em>,
};
