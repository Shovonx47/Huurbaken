'use client';

import {useRef, useState} from 'react';

import {ButtonLink} from '@/components/Button';
import type {RoutePath} from '@/i18n/config';
import {cn} from '@/lib/utils';
import {useMotion} from '@/motion/MotionProvider';
import {ScrollTrigger, useGSAP} from '@/motion/gsap-setup';
import {ProcessScene} from '@/three/ProcessScene';

export type ProcessStepItem = {
  number: string;
  title: string;
  summary: string;
};

type CondensedProcessProps = {
  steps: readonly ProcessStepItem[];
  ctaLabel: string;
  ctaHref: RoutePath;
  sceneAlt: string;
};

/**
 * Three-step overview for the home page: DOM steps drive the cutaway Altbau
 * 3D floor highlight via GSAP ScrollTrigger on desktop and click selection.
 */
export function CondensedProcess({steps, ctaLabel, ctaHref, sceneAlt}: CondensedProcessProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const {reducedMotion} = useMotion();
  const containerRef = useRef<HTMLDivElement>(null);
  const stepRefs = useRef<(HTMLDivElement | null)[]>([]);

  useGSAP(
    () => {
      if (reducedMotion) return;

      const triggers = stepRefs.current.map((el, index) => {
        if (!el) return null;
        return ScrollTrigger.create({
          trigger: el,
          start: 'top 58%',
          end: 'bottom 42%',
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

  const progress = (activeIndex + 1) / steps.length;

  return (
    <div ref={containerRef} className="grid grid-cols-12 items-start gap-y-10 lg:gap-x-12">
      <div className="col-span-12 lg:sticky lg:top-28 lg:order-last lg:col-span-6">
        <ProcessScene stepsCount={steps.length} activeStep={activeIndex} alt={sceneAlt} />
      </div>

      <div className="col-span-12 lg:col-span-6">
        <div className="relative space-y-10 pl-2">
          {/* Vertical hairline track synced with step selection */}
          <div aria-hidden="true" className="absolute top-3 bottom-3 left-2 w-px bg-stone">
            <div
              className="h-full w-full origin-top bg-amber transition-transform duration-300 ease-brand"
              style={{transform: `scaleY(${progress})`}}
            />
          </div>

          {steps.map((step, index) => {
            const isActive = index === activeIndex;
            return (
              <div
                key={step.number}
                ref={(el) => {
                  stepRefs.current[index] = el;
                }}
                className="relative pl-8"
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    'absolute top-2.5 left-0 size-2 rounded-full border transition-colors duration-300 ease-brand',
                    isActive ? 'border-amber bg-amber' : 'border-stone bg-paper-2',
                  )}
                />
                <button
                  type="button"
                  onClick={() => setActiveIndex(index)}
                  aria-pressed={isActive}
                  className="w-full cursor-pointer text-left transition-colors duration-300 ease-brand"
                >
                  <p className="font-mono text-eyebrow tracking-wide text-ink-2 uppercase">
                    {step.number}
                  </p>
                  <h3
                    className={cn(
                      'mt-2 font-display text-heading transition-colors duration-300 ease-brand',
                      isActive ? 'text-ink' : 'text-ink-2',
                    )}
                  >
                    {step.title}
                  </h3>
                  <p className="mt-3 max-w-[46ch] text-body text-ink-2">{step.summary}</p>
                </button>
              </div>
            );
          })}
        </div>

        <div className="mt-10 pl-8 sm:pl-10">
          <ButtonLink href={ctaHref} variant="secondary">
            {ctaLabel}
          </ButtonLink>
        </div>
      </div>
    </div>
  );
}
