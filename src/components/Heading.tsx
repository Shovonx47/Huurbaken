import {cva, type VariantProps} from 'class-variance-authority';
import {createElement, type ReactNode} from 'react';

import {cn} from '@/lib/utils';

const headingVariants = cva('font-display text-balance hyphens-auto', {
  variants: {
    size: {
      display: 'text-display font-semibold',
      title: 'text-title font-semibold',
      heading: 'text-heading font-medium',
    },
    tone: {
      ink: 'text-ink',
      paper: 'text-paper',
    },
  },
  defaultVariants: {
    size: 'heading',
    tone: 'ink',
  },
});

type HeadingProps = VariantProps<typeof headingVariants> & {
  as?: 'h1' | 'h2' | 'h3' | 'h4';
  id?: string;
  className?: string;
  children: ReactNode;
};

/** Fraunces headings with balanced wrapping; the level stays semantic. */
export function Heading({as = 'h2', size, tone, id, className, children}: HeadingProps) {
  return createElement(as, {id, className: cn(headingVariants({size, tone}), className)}, children);
}
