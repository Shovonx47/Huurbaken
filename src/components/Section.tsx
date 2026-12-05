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
      sm: 'py-12 sm:py-16',
      md: 'py-16 sm:py-24',
      lg: 'py-20 sm:py-32',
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
