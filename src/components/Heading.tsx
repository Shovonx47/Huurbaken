'use client';

import { cva, type VariantProps } from 'class-variance-authority';
import { useRef, type ReactNode } from 'react';

import { cn } from '@/lib/utils';
import { useSplitHeadingReveal } from '@/motion/hooks';

const headingVariants = cva('font-display text-balance hyphens-manual', {
  variants: {
    size: {
      display: 'text-display',
      title: 'text-title',
      heading: 'text-heading',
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
  animate?: boolean;
  className?: string;
  children: ReactNode;
};

/**
 * Fraunces headings with SplitText line-mask rises and balanced manual wrapping.
 * Primary hero H1 reveals strictly with transform so SSR text stays visible for LCP.
 */
export function Heading({
  as = 'h2',
  size,
  tone,
  id,
  animate = true,
  className,
  children,
}: HeadingProps) {
  const ref = useRef<HTMLHeadingElement>(null);
  const isHero = as === 'h1';
  const classes = cn(headingVariants({ size, tone }), className);

  useSplitHeadingReveal(ref, {
    isHero,
    disabled: !animate || as === 'h4',
  });

  if (as === 'h1') {
    return (
      <h1 id={id} ref={ref} className={classes}>
        {children}
      </h1>
    );
  }
  if (as === 'h3') {
    return (
      <h3 id={id} ref={ref} className={classes}>
        {children}
      </h3>
    );
  }
  if (as === 'h4') {
    return (
      <h4 id={id} ref={ref} className={classes}>
        {children}
      </h4>
    );
  }

  return (
    <h2 id={id} ref={ref} className={classes}>
      {children}
    </h2>
  );
}
