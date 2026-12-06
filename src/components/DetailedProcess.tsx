'use client';

import type {ReactNode} from 'react';
import {useRef, useState} from 'react';

import {cn} from '@/lib/utils';
import {useMotion} from '@/motion/MotionProvider';
import {ScrollTrigger, useGSAP} from '@/motion/gsap-setup';
import {ProcessScene} from '@/three/ProcessScene';

export type DetailedProcessStep = {
  number: string;
  title: string;
  body: string;
};

type DetailedProcessProps = {
  introSlot: ReactNode;
  stepsHeaderSlot: ReactNode;
  steps: readonly DetailedProcessStep[];
  sceneAlt: string;
};

/**
 * Full 5-stage process layout for `/how-it-works`. Sticky cutaway Altbau scene
 * stays synchronized with the DOM steps via GSAP ScrollTrigger and click focus.
 */
export function DetailedProcess({
  introSlot,
  stepsHeaderSlot,
  steps,
  sceneAlt,
}: DetailedProcessProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const {reducedMotion} = useMotion();
  const containerRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLLIElement | null)[]>([]);

  useGSAP(
    () => {
      if (reducedMotion) return;

      const triggers = itemRefs.current.map((el, index) => {
        if (!el) return null;
        return ScrollTrigger.create({
          trigger: el,
          start: 'top 56%',
          end: 'bottom 44%',
          onEnter: () => setActiveIndex(index),
          onEnterBack: () => setActiveIndex(index),
        });
      });

      return () => {
        triggers.forEach((st) => st?.kill());
      };
    },
    {scope: containerRef, dependencies: [reducedMotion, steps.length]},
  );

  return (
    <div ref={containerRef} className="mt-5 grid grid-cols-12 items-start gap-y-10 lg:gap-x-10 xl:gap-x-12">
      <div className="col-span-12 min-w-0 space-y-8 lg:sticky lg:top-28 lg:col-span-5">
        <div>{introSlot}</div>
        <ProcessScene stepsCount={steps.length} activeStep={activeIndex} alt={sceneAlt} />
      </div>

      <div className="col-span-12 min-w-0 lg:col-span-7">
        {stepsHeaderSlot}
        <ol className="mt-8 divide-y divide-stone border-y border-stone">
          {steps.map((step, index) => {
            const isActive = index === activeIndex;
            return (
              <li
                key={step.number}
                ref={(el) => {
                  itemRefs.current[index] = el;
                }}
                onMouseEnter={() => setActiveIndex(index)}
                className={cn(
                  'grid gap-4 py-8 transition-colors duration-300 sm:grid-cols-12',
                  isActive ? 'border-l-2 border-l-amber pl-4' : 'pl-4',
                )}
              >
                <span
                  className={cn(
                    'font-mono text-small tabular-nums sm:col-span-2',
                    isActive ? 'font-medium text-ink' : 'text-muted',
                  )}
                >
                  {step.number}
                </span>
                <div className="sm:col-span-10">
                  <h3 className="font-display text-heading font-normal text-ink">{step.title}</h3>
                  <p className="mt-3 max-w-[56ch] text-body text-ink-2">{step.body}</p>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}
