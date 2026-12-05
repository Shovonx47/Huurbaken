import {cn} from '@/lib/utils';

type QuoteProps = {
  quote: string;
  author: string;
  meta: string;
  className?: string;
};

/** Editorial owner quote without portrait images. */
export function Quote({quote, author, meta, className}: QuoteProps) {
  return (
    <figure className={cn('flex flex-col justify-between border-t border-stone pt-6', className)}>
      <blockquote className="text-lead text-ink">{quote}</blockquote>
      <figcaption className="mt-6 text-small text-ink-2">
        <span className="font-medium text-ink">{author}</span>
        <span aria-hidden className="mx-2 inline-block size-1 rounded-full bg-stone align-middle" />
        <span>{meta}</span>
      </figcaption>
    </figure>
  );
}
