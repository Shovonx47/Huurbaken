'use client';

import type {RefObject} from 'react';

import {useMotion} from '@/motion/MotionProvider';
import {gsap, SplitText, useGSAP} from '@/motion/gsap-setup';
import {MOTION_DURATION, MOTION_EASE} from '@/motion/tokens';

/**
 * Line-masked SplitText heading rise after `document.fonts.ready` with
 * `autoSplit: true` for responsive resize. Hero headings animate strictly with
 * `transform` (never `opacity: 0`) so LCP is unaffected.
 */
export function useSplitHeadingReveal(
  ref: RefObject<HTMLElement | null>,
  {isHero = false, disabled = false}: {isHero?: boolean; disabled?: boolean} = {},
) {
  const {reducedMotion} = useMotion();

  useGSAP(
    () => {
      const el = ref.current;
      if (!el || reducedMotion || disabled) return;

      let killed = false;
      let split: SplitText | undefined;

      const init = async () => {
        if (typeof document !== 'undefined' && document.fonts) {
          await document.fonts.ready;
        }
        if (killed || !ref.current) return;

        split = SplitText.create(el, {
          type: 'lines',
          mask: 'lines',
          autoSplit: true,
          onSplit(self) {
            for (const mask of self.masks) {
              if (mask instanceof HTMLElement) {
                mask.style.paddingBottom = '0.14em';
                mask.style.marginBottom = '-0.14em';
              }
            }
            return gsap.from(self.lines, {
              yPercent: isHero ? 16 : 28,
              opacity: isHero ? 1 : 0,
              duration: isHero ? 0.65 : MOTION_DURATION.reveal,
              stagger: MOTION_DURATION.splitStagger,
              ease: MOTION_EASE.gsapPower4Out,
              clearProps: 'transform,opacity,willChange',
              onComplete() {
                for (const mask of self.masks) {
                  if (mask instanceof HTMLElement) {
                    mask.style.overflow = 'visible';
                  }
                }
              },
              scrollTrigger: isHero
                ? undefined
                : {
                    trigger: el,
                    start: 'top 90%',
                    once: true,
                  },
            });
          },
        });
      };

      void init();

      return () => {
        killed = true;
        split?.revert();
      };
    },
    {dependencies: [reducedMotion, isHero, disabled]},
  );
}

/** Restrained editorial photo settle (`1.03 -> 1`) and whisper-subtle transform parallax (never zoom-jarring). */
export function usePhotoRevealParallax(
  wrapperRef: RefObject<HTMLElement | null>,
  mediaRef: RefObject<HTMLElement | null>,
) {
  const {reducedMotion} = useMotion();

  useGSAP(
    () => {
      const wrap = wrapperRef.current;
      const media = mediaRef.current;
      if (!wrap || !media || reducedMotion) return;

      gsap.fromTo(
        wrap,
        {opacity: 0.9},
        {
          opacity: 1,
          duration: MOTION_DURATION.reveal,
          ease: MOTION_EASE.gsapPower3Out,
          clearProps: 'opacity,willChange',
          scrollTrigger: {
            trigger: wrap,
            start: 'top 90%',
            once: true,
          },
        },
      );

      gsap.fromTo(
        media,
        {scale: 1.03},
        {
          scale: 1,
          duration: MOTION_DURATION.reveal,
          ease: MOTION_EASE.gsapExpoOut,
          scrollTrigger: {
            trigger: wrap,
            start: 'top 90%',
            once: true,
          },
        },
      );

      gsap.fromTo(
        media,
        {yPercent: -1.5},
        {
          yPercent: 1.5,
          ease: 'none',
          scrollTrigger: {
            trigger: wrap,
            start: 'top bottom',
            end: 'bottom top',
            scrub: 0.35,
          },
        },
      );
    },
    {dependencies: [reducedMotion]},
  );
}

/** Fine-pointer magnetic pull (max 8px) cleanly reset on pointer leave or reduced motion. */
export function useMagneticCta(ref: RefObject<HTMLElement | null>, enabled: boolean) {
  const {reducedMotion} = useMotion();

  useGSAP(
    () => {
      const el = ref.current;
      if (!el || !enabled || reducedMotion || typeof window === 'undefined') return;
      if (!window.matchMedia('(pointer: fine) and (hover: hover)').matches) return;

      const xTo = gsap.quickTo(el, 'x', {
        duration: MOTION_DURATION.magneticFollow,
        ease: MOTION_EASE.gsapExpoOut,
      });
      const yTo = gsap.quickTo(el, 'y', {
        duration: MOTION_DURATION.magneticFollow,
        ease: MOTION_EASE.gsapExpoOut,
      });

      const onMove = (event: PointerEvent) => {
        if (event.pointerType !== 'mouse') return;
        const rect = el.getBoundingClientRect();
        const relX = (event.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
        const relY = (event.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
        xTo(Math.max(-1, Math.min(1, relX)) * MOTION_DURATION.magneticMaxPx);
        yTo(Math.max(-1, Math.min(1, relY)) * MOTION_DURATION.magneticMaxPx);
      };

      const onLeave = () => {
        xTo(0);
        yTo(0);
      };

      el.addEventListener('pointermove', onMove, {passive: true});
      el.addEventListener('pointerleave', onLeave);

      return () => {
        el.removeEventListener('pointermove', onMove);
        el.removeEventListener('pointerleave', onLeave);
        gsap.set(el, {clearProps: 'x,y'});
      };
    },
    {dependencies: [enabled, reducedMotion]},
  );
}
