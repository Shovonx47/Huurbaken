import {cva, type VariantProps} from 'class-variance-authority';
import type {ReactNode} from 'react';

import {cn} from '@/lib/utils';

const sectionVariants = cva('relative', {
  variants: {
    tone: {
      paper: 'bg-paper text-ink',
      paper2: 'bg-paper-2 text-ink',
      ink: 'bg-ink text-paper',
    },
    pad: {
      none: '',
      sm: 'py-[var(--spacing-section-sm)]',
      md: 'py-[var(--spacing-section-md)]',
      lg: 'py-[var(--spacing-section)]',
      inner: 'pt-[var(--spacing-page-top)] pb-[var(--spacing-section)]',
    },
  },
  defaultVariants: {
    tone: 'paper',
    pad: 'md',
  },
});

type SectionProps = VariantProps<typeof sectionVariants> & {
  id?: string;
  className?: string;
  children: ReactNode;
};

export function Section({id, tone, pad, className, children}: SectionProps) {
  return (
    <section id={id} className={cn(sectionVariants({tone, pad}), className)}>
      {children}
    </section>
  );
}
