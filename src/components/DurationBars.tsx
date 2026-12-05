'use client';

import {m, useReducedMotion} from 'motion/react';

import {cn} from '@/lib/utils';

export type DurationBarItem = {
  id: string;
  label: string;
  valueLabel: string;
  proportion: number;
  highlight?: boolean;
};

type DurationBarsProps = {
  items: readonly DurationBarItem[];
  className?: string;
};

/**
 * Horizontal duration comparison bars animated strictly via transform (`scaleX`).
 */
export function DurationBars({items, className}: DurationBarsProps) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div className={cn('space-y-6', className)}>
      {items.map((item) => {
        const widthPercent = `${Math.max(12, Math.min(100, Math.round(item.proportion * 100)))}%`;

        return (
          <div key={item.id} className="space-y-2">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="text-small font-medium text-ink">{item.label}</p>
              <p className="font-mono text-small text-ink-2 tabular-nums">{item.valueLabel}</p>
            </div>
            <div className="h-3 w-full overflow-hidden rounded-xs border border-stone bg-paper-2">
              <m.div
                style={{width: widthPercent}}
                className={cn('h-full origin-left', item.highlight ? 'bg-amber' : 'bg-ink-2/35')}
                initial={prefersReducedMotion ? {scaleX: 1} : {scaleX: 0}}
                whileInView={{scaleX: 1}}
                viewport={{once: true, amount: 0.4}}
                transition={{duration: prefersReducedMotion ? 0 : 0.65, ease: [0.22, 1, 0.36, 1]}}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
