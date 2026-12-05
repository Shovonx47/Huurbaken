'use client';

import { useImperativeHandle, useRef } from 'react';

import { gsap } from '@/motion/gsap-setup';
import { MOTION_DURATION, MOTION_EASE } from '@/motion/tokens';

const STRIP_TOPS = [
  'polygon(0 8%, 50% 0, 100% 8%, 100% 100%, 0 100%)',
  'polygon(0 0, 100% 0, 100% 100%, 0 100%)',
  'polygon(0 6%, 50% 0, 100% 6%, 100% 100%, 0 100%)',
  'polygon(0 0, 100% 0, 100% 100%, 0 100%)',
  'polygon(0 7%, 50% 0, 100% 7%, 100% 100%, 0 100%)',
  'polygon(0 0, 100% 0, 100% 100%, 0 100%)',
  'polygon(0 9%, 50% 0, 100% 9%, 100% 100%, 0 100%)',
] as const;

export type TransitionOverlayHandle = {
  playRouteExit: (destinationTitle: string) => Promise<void>;
  playRouteEnter: () => Promise<void>;
  playLanguageCrossfadeOut: () => Promise<void>;
  playLanguageCrossfadeIn: () => Promise<void>;
  cancelAndClear: () => void;
};

type TransitionOverlayProps = {
  handleRef: React.RefObject<TransitionOverlayHandle | null>;
  title: string;
  mode: 'idle' | 'route' | 'language';
};

/**
 * 7-strip skyline curtain (`bg-ink`) for internal route navigation and light
 * `bg-paper` veil for same-page language switches. Never intercepts pointer
 * events when idle.
 */
export function TransitionOverlay({ handleRef, title, mode }: TransitionOverlayProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const stripsRef = useRef<(HTMLDivElement | null)[]>([]);
  const titleWrapRef = useRef<HTMLDivElement>(null);
  const windowRef = useRef<HTMLSpanElement>(null);
  const paperVeilRef = useRef<HTMLDivElement>(null);
  const activeTimelineRef = useRef<gsap.core.Timeline | null>(null);

  useImperativeHandle(
    handleRef,
    () => ({
      cancelAndClear() {
        activeTimelineRef.current?.kill();
        activeTimelineRef.current = null;
        const strips = stripsRef.current.filter(Boolean);
        if (strips.length) {
          gsap.set(strips, { yPercent: 105 });
        }
        if (titleWrapRef.current) {
          gsap.set(titleWrapRef.current, { opacity: 0, y: 12 });
        }
        if (windowRef.current) {
          gsap.set(windowRef.current, { opacity: 0, scale: 0.85 });
        }
        if (paperVeilRef.current) {
          gsap.set(paperVeilRef.current, { opacity: 0 });
        }
      },

      playRouteExit() {
        return new Promise<void>((resolve) => {
          activeTimelineRef.current?.kill();
          const strips = stripsRef.current.filter(Boolean);
          const tl = gsap.timeline({ onComplete: resolve });
          activeTimelineRef.current = tl;

          gsap.set(strips, { yPercent: 105 });
          if (titleWrapRef.current) gsap.set(titleWrapRef.current, { opacity: 0, y: 10 });
          if (windowRef.current) gsap.set(windowRef.current, { opacity: 0, scale: 0.85 });

          tl.to(strips, {
            yPercent: 0,
            duration: MOTION_DURATION.transitionExit,
            stagger: { each: 0.03, from: 'edges' },
            ease: MOTION_EASE.gsapExpoOut,
          });

          if (titleWrapRef.current) {
            tl.to(
              titleWrapRef.current,
              {
                opacity: 1,
                y: 0,
                duration: 0.3,
                ease: MOTION_EASE.gsapPower3Out,
              },
              '-=0.28',
            );
          }

          if (windowRef.current) {
            tl.to(
              windowRef.current,
              {
                opacity: 1,
                scale: 1,
                duration: 0.22,
                ease: MOTION_EASE.gsapExpoOut,
              },
              '-=0.18',
            );
          }
        });
      },

      playRouteEnter() {
        return new Promise<void>((resolve) => {
          activeTimelineRef.current?.kill();
          const strips = stripsRef.current.filter(Boolean);
          const tl = gsap.timeline({
            onComplete: () => {
              if (strips.length) gsap.set(strips, { yPercent: 105 });
              resolve();
            },
          });
          activeTimelineRef.current = tl;

          if (titleWrapRef.current) {
            tl.to(titleWrapRef.current, {
              opacity: 0,
              y: -10,
              duration: 0.16,
              ease: MOTION_EASE.gsapPower3Out,
            });
          }

          tl.to(
            strips,
            {
              yPercent: -105,
              duration: MOTION_DURATION.transitionEnter,
              stagger: { each: 0.02, from: 'center' },
              ease: MOTION_EASE.gsapExpoOut,
            },
            '<',
          );
        });
      },

      playLanguageCrossfadeOut() {
        return new Promise<void>((resolve) => {
          activeTimelineRef.current?.kill();
          if (!paperVeilRef.current) {
            resolve();
            return;
          }
          const tl = gsap.timeline({ onComplete: resolve });
          activeTimelineRef.current = tl;
          tl.to(paperVeilRef.current, {
            opacity: 0.85,
            duration: MOTION_DURATION.langFade * 0.5,
            ease: MOTION_EASE.gsapPower3Out,
          });
        });
      },

      playLanguageCrossfadeIn() {
        return new Promise<void>((resolve) => {
          activeTimelineRef.current?.kill();
          if (!paperVeilRef.current) {
            resolve();
            return;
          }
          const tl = gsap.timeline({ onComplete: resolve });
          activeTimelineRef.current = tl;
          tl.fromTo(
            paperVeilRef.current,
            { opacity: 0.72 },
            {
              opacity: 0,
              duration: MOTION_DURATION.langFade * 0.65,
              ease: MOTION_EASE.gsapPower3Out,
            },
          );
        });
      },
    }),
    [],
  );

  return (
    <div
      ref={rootRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[70] overflow-hidden"
    >
      <div
        className={
          mode === 'route' ? 'grid h-full w-full grid-cols-7' : 'hidden h-full w-full grid-cols-7'
        }
      >
        {STRIP_TOPS.map((clipPath, idx) => (
          <div
            key={idx}
            ref={(el) => {
              stripsRef.current[idx] = el;
            }}
            style={{ clipPath, transform: 'translateY(105%)' }}
            className="-mt-[6vh] h-[112vh] w-full bg-ink will-change-transform"
          />
        ))}
      </div>

      <div
        ref={titleWrapRef}
        style={{ opacity: 0 }}
        className={
          mode === 'route' ? 'absolute inset-0 flex items-center justify-center px-6' : 'hidden'
        }
      >
        <div className="flex items-center gap-4">
          <span
            ref={windowRef}
            className="inline-block h-6 w-4 rounded-[1px] bg-amber shadow-[0_0_24px_rgba(233,162,59,0.55)]"
          />
          <p className="font-display text-title font-normal text-paper italic">{title}</p>
        </div>
      </div>

      <div
        ref={paperVeilRef}
        style={{ opacity: 0 }}
        className="absolute inset-0 bg-paper will-change-[opacity]"
      />
    </div>
  );
}
