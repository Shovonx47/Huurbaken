'use client';

import {m} from 'motion/react';

import {cn} from '@/lib/utils';
import {useMotion} from '@/motion/MotionProvider';
import {MOTION_DURATION, MOTION_EASE} from '@/motion/tokens';

export type LitWindowStep = {
  number: string;
  title: string;
};

type LitWindowProgressProps = {
  steps: readonly LitWindowStep[];
  currentStep: number;
  ariaLabel: string;
};

/**
 * Three-pane architectural progress bar inspired by "the light left on":
 * active and completed panes warm to amber with reduced-motion fallback.
 */
export function LitWindowProgress({steps, currentStep, ariaLabel}: LitWindowProgressProps) {
  const {reducedMotion} = useMotion();

  return (
    <nav aria-label={ariaLabel} className="mb-6 sm:mb-8">
      <ol className="grid grid-cols-3 gap-2 sm:gap-4">
        {steps.map((step, index) => {
          const isActive = index === currentStep;
          const isCompleted = index < currentStep;
          const lit = isActive || isCompleted;

          return (
            <li
              key={step.number}
              aria-current={isActive ? 'step' : undefined}
              className={cn(
                'relative rounded-sm border p-2.5 transition-colors duration-300 ease-brand sm:p-3',
                isActive
                  ? 'border-ink bg-paper-2'
                  : isCompleted
                    ? 'border-stone bg-paper-2/60'
                    : 'border-stone bg-paper',
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[0.6875rem] text-ink-2 sm:text-eyebrow">{step.number}</span>
                <span
                  aria-hidden="true"
                  className={cn(
                    'relative inline-block h-3.5 w-3 overflow-hidden rounded-[1px] border sm:h-4',
                    lit ? 'border-amber-deep bg-ink' : 'border-stone bg-paper',
                  )}
                >
                  <m.span
                    className="absolute inset-0 block bg-amber"
                    initial={false}
                    animate={{
                      opacity: lit ? (isActive ? 1 : 0.72) : 0,
                      scaleY: lit ? 1 : 0.2,
                    }}
                    transition={
                      reducedMotion
                        ? {duration: 0}
                        : {duration: MOTION_DURATION.base, ease: MOTION_EASE.tupleExpoOut}
                    }
                    style={{transformOrigin: 'bottom'}}
                  />
                </span>
              </div>
              <p
                className={cn(
                  'mt-2 text-[0.8125rem] leading-snug font-medium hyphens-auto sm:text-small',
                  isActive ? 'text-ink' : 'text-ink-2',
                )}
              >
                {step.title}
              </p>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
