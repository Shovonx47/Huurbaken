'use client';

import {useRef, type ReactNode} from 'react';

import {cn} from '@/lib/utils';
import {useMotion} from '@/motion/MotionProvider';
import {gsap, useGSAP} from '@/motion/gsap-setup';
import {MOTION_DURATION, MOTION_EASE} from '@/motion/tokens';

type BlockRevealProps = {
  children: ReactNode;
  className?: string;
};

/** Whole-block scroll fade & rise (`opacity` + `transform` only), skipped when reduced motion is active. */
export function BlockReveal({children, className}: BlockRevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  const {reducedMotion} = useMotion();

  useGSAP(
    () => {
      const el = ref.current;
      if (!el || reducedMotion) return;

      gsap.from(el, {
        y: 10,
        opacity: 0,
        duration: MOTION_DURATION.base,
        ease: MOTION_EASE.gsapPower3Out,
        clearProps: 'transform,opacity,willChange',
        scrollTrigger: {
          trigger: el,
          start: 'top 90%',
          once: true,
        },
      });
    },
    {dependencies: [reducedMotion]},
  );

  return (
    <div ref={ref} className={cn(className)}>
      {children}
    </div>
  );
}
