'use client';

import {useRef} from 'react';

import {useMotion} from '@/motion/MotionProvider';
import {gsap, ScrollTrigger, useGSAP} from '@/motion/gsap-setup';

/** Thin top scroll-progress line driven strictly by `transform: scaleX(...)`. */
export function ScrollProgressBar() {
  const barRef = useRef<HTMLDivElement>(null);
  const {reducedMotion} = useMotion();

  useGSAP(
    () => {
      if (reducedMotion || !barRef.current) return;

      gsap.set(barRef.current, {scaleX: 0});
      const trigger = ScrollTrigger.create({
        start: 0,
        end: () => ScrollTrigger.maxScroll(window) || 1,
        scrub: 0.15,
        onUpdate: (self) => {
          if (barRef.current) {
            barRef.current.style.transform = `scaleX(${self.progress})`;
          }
        },
      });

      return () => {
        trigger.kill();
      };
    },
    {dependencies: [reducedMotion]},
  );

  if (reducedMotion) {
    return null;
  }

  return (
    <div
      ref={barRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-50 h-0.5 origin-left bg-amber will-change-transform"
    />
  );
}
