import type {ReactNode} from 'react';

import {cn} from '@/lib/utils';

type EyebrowProps = {
  tone?: 'ink' | 'paper' | 'paper2';
  className?: string;
  children: ReactNode;
};

/** Small uppercase label with a short amber rule: the section marker. */
export function Eyebrow({tone = 'ink', className, children}: EyebrowProps) {
  const textTone =
    tone === 'paper' ? 'text-stone' : tone === 'paper2' ? 'text-ink-2' : 'text-muted';

  return (
    <span
      className={cn(
        'inline-flex items-center gap-3 text-eyebrow hyphens-auto uppercase',
        textTone,
        className,
      )}
    >
      <span aria-hidden className="h-px w-6 shrink-0 bg-amber" />
      <span>{children}</span>
    </span>
  );
}
