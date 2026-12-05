'use client';

import {useEffect, useRef, useSyncExternalStore} from 'react';

import {useMotion} from '@/motion/MotionProvider';
import {gsap} from '@/motion/gsap-setup';
import {MOTION_DURATION, MOTION_EASE} from '@/motion/tokens';

const FINE_POINTER_QUERY = '(pointer: fine) and (hover: hover)';

function subscribeFinePointer(cb: () => void) {
  const mq = window.matchMedia(FINE_POINTER_QUERY);
  mq.addEventListener('change', cb);
  return () => mq.removeEventListener('change', cb);
}

function getFinePointerSnapshot() {
  return window.matchMedia(FINE_POINTER_QUERY).matches;
}

/**
 * Quiet hairline architectural reticle for fine pointers (`hover: hover and pointer: fine`).
 * Stays nearly invisible at rest, illuminates softly on interactive controls and
 * fades out cleanly when idle so it never sits like a floating bright dot over copy.
 */
export function CustomCursor() {
  const {reducedMotion} = useMotion();
  const isFinePointer = useSyncExternalStore(
    subscribeFinePointer,
    getFinePointerSnapshot,
    () => false,
  );
  const enabled = isFinePointer && !reducedMotion;

  const ringRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!enabled || !ringRef.current) {
      return;
    }

    const ring = ringRef.current;
    const xRing = gsap.quickTo(ring, 'x', {
      duration: MOTION_DURATION.cursorFollow,
      ease: MOTION_EASE.gsapExpoOut,
    });
    const yRing = gsap.quickTo(ring, 'y', {
      duration: MOTION_DURATION.cursorFollow,
      ease: MOTION_EASE.gsapExpoOut,
    });

    let visible = false;
    let idleTimer: number | null = null;

    const resetIdleTimer = () => {
      if (idleTimer !== null) window.clearTimeout(idleTimer);
      idleTimer = window.setTimeout(() => {
        visible = false;
        gsap.to(ring, {
          opacity: 0,
          duration: 0.35,
          ease: MOTION_EASE.gsapPower3Out,
          overwrite: 'auto',
        });
      }, 1600);
    };

    const setHoverState = (active: boolean) => {
      gsap.to(ring, {
        scale: active ? 1.45 : 1,
        opacity: active ? 0.72 : 0.28,
        borderColor: active ? '#e9a23b' : '#10303a',
        duration: MOTION_DURATION.fast,
        ease: MOTION_EASE.gsapExpoOut,
        overwrite: 'auto',
      });
    };

    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;

      if (!visible) {
        visible = true;
      }

      xRing(event.clientX);
      yRing(event.clientY);

      const target = event.target as HTMLElement | null;
      const interactive = Boolean(
        target?.closest('a, button, summary, [role="button"], [role="menuitem"], input, select'),
      );
      setHoverState(interactive);
      resetIdleTimer();
    };

    const onLeave = () => {
      if (idleTimer !== null) window.clearTimeout(idleTimer);
      visible = false;
      gsap.set(ring, {opacity: 0});
    };

    window.addEventListener('pointermove', onMove, {passive: true});
    document.addEventListener('mouseleave', onLeave);

    return () => {
      if (idleTimer !== null) window.clearTimeout(idleTimer);
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('mouseleave', onLeave);
    };
  }, [enabled]);

  if (!enabled) {
    return null;
  }

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[75] overflow-hidden">
      <div
        ref={ringRef}
        className="fixed top-0 left-0 -mt-3 -ml-3 size-6 rounded-full border border-ink/40 opacity-0 shadow-[0_0_0_1px_rgba(245,241,232,0.35)]"
      />
    </div>
  );
}
