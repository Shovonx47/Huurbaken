'use client';

import {useMotion} from '@/motion/MotionProvider';
import {cn} from '@/lib/utils';

type ReduceMotionToggleProps = {
  label: string;
  className?: string;
};

/**
 * Footer control persisting reduced-motion preference in `localStorage` and
 * disabling smooth scroll, cursor, transitions and WebGL scenes immediately.
 */
export function ReduceMotionToggle({label, className}: ReduceMotionToggleProps) {
  const {reducedMotion, setUserReducedMotion} = useMotion();

  return (
    <button
      type="button"
      role="switch"
      aria-checked={reducedMotion}
      onClick={() => setUserReducedMotion(!reducedMotion)}
      className={cn(
        'inline-flex min-h-[44px] cursor-pointer items-center gap-2.5 text-small text-stone transition-colors duration-150 hover:text-paper',
        className,
      )}
    >
      <span>{label}</span>
      <span
        aria-hidden="true"
        className={cn(
          'relative inline-flex h-4 w-7 shrink-0 items-center rounded-full border transition-colors duration-200',
          reducedMotion ? 'border-amber bg-amber/25' : 'border-paper/35 bg-paper/10',
        )}
      >
        <span
          className={cn(
            'block size-2.5 rounded-full transition-transform duration-200',
            reducedMotion ? 'translate-x-3.5 bg-amber' : 'translate-x-0.5 bg-stone',
          )}
        />
      </span>
    </button>
  );
}
