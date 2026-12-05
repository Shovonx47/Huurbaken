'use client';

import {animate, useInView, useReducedMotion} from 'motion/react';
import {useFormatter} from 'next-intl';
import {useEffect, useRef, useState} from 'react';

import {cn} from '@/lib/utils';

export type StatProps = {
  label: string;
  kind: 'integer' | 'percent' | 'range' | 'plus';
  value: number;
  maxValue?: number;
  className?: string;
};

/**
 * Editorial metric figure with scroll-triggered count-up.
 *
 * Renders the final width invisibly underneath the animated value so the layout
 * never shifts during counting, and shows the final value immediately under
 * `prefers-reduced-motion`.
 */
export function Stat({label, kind, value, maxValue, className}: StatProps) {
  const ref = useRef<HTMLDivElement>(null);
  const format = useFormatter();
  const isInView = useInView(ref, {once: true, amount: 0.3});
  const prefersReducedMotion = useReducedMotion();

  const [current, setCurrent] = useState(value);
  const [currentMax, setCurrentMax] = useState(maxValue ?? value);
  const hasAnimated = useRef(false);

  useEffect(() => {
    if (!isInView || prefersReducedMotion || hasAnimated.current) {
      return;
    }

    hasAnimated.current = true;
    const ease = [0.22, 1, 0.36, 1] as const;

    const c1 = animate(0, value, {
      duration: 0.85,
      ease,
      onUpdate: (latest) => setCurrent(Math.round(latest)),
    });

    const c2 =
      kind === 'range' && typeof maxValue === 'number'
        ? animate(0, maxValue, {
            duration: 0.85,
            ease,
            onUpdate: (latest) => setCurrentMax(Math.round(latest)),
          })
        : undefined;

    return () => {
      c1.stop();
      c2?.stop();
    };
  }, [isInView, kind, maxValue, prefersReducedMotion, value]);

  const formatFigure = (primary: number, secondary?: number) => {
    if (kind === 'percent') {
      return format.number(primary / 100, 'percent');
    }

    if (kind === 'range' && typeof secondary === 'number') {
      return `${format.number(primary, 'integer')}\u2013${format.number(secondary, 'integer')}`;
    }

    if (kind === 'plus') {
      return `${format.number(primary, 'integer')}+`;
    }

    return format.number(primary, 'integer');
  };

  const finalDisplay = formatFigure(value, maxValue);
  const liveDisplay = prefersReducedMotion ? finalDisplay : formatFigure(current, currentMax);

  return (
    <div ref={ref} className={cn('min-w-0', className)}>
      <dd className="font-display text-title text-ink tabular-nums">
        <span className="sr-only">{finalDisplay}</span>
        <span aria-hidden className="inline-grid">
          <span className="invisible col-start-1 row-start-1 select-none">{finalDisplay}</span>
          <span className="col-start-1 row-start-1">{liveDisplay}</span>
        </span>
      </dd>
      <dt className="mt-2 text-small text-ink-2">{label}</dt>
    </div>
  );
}
