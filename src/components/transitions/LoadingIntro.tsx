'use client';

import {useTranslations} from 'next-intl';
import {useCallback, useEffect, useRef} from 'react';

import {gsap} from '@/motion/gsap-setup';
import {
  computeCombinedProgress,
  getLoadingSnapshot,
  markFontsReady,
  markPosterReady,
  subscribeLoading,
} from '@/motion/loading-bus';
import {INTRO_SEEN_STORAGE_KEY} from '@/motion/reduced-motion';
import {MOTION_DURATION, MOTION_EASE} from '@/motion/tokens';

type LoadingIntroProps = {
  active: boolean;
  onComplete: () => void;
};

const BUILDINGS = [
  {gable: false, finalScale: 0.72, tone: 'bg-ink-2'},
  {gable: true, finalScale: 0.88, tone: 'bg-ink-2/90'},
  {gable: false, finalScale: 0.65, tone: 'bg-ink-2'},
  {gable: true, finalScale: 0.94, tone: 'bg-ink-2/95'},
  {gable: true, finalScale: 1.0, tone: 'bg-ink-2'},
  {gable: false, finalScale: 0.84, tone: 'bg-ink-2/90'},
  {gable: true, finalScale: 0.9, tone: 'bg-ink-2'},
  {gable: false, finalScale: 0.68, tone: 'bg-ink-2/85'},
  {gable: true, finalScale: 0.78, tone: 'bg-ink-2'},
] as const;

/**
 * First-visit session intro ("the light left on"): 9 architectural skyline
 * silhouettes rising in step with DOM/font/poster progress (never waiting on 3D),
 * zero mid-timeline React state re-renders, and an independent plain `setTimeout`
 * watchdog guaranteeing exit completion.
 */
export function LoadingIntro({active, onComplete}: LoadingIntroProps) {
  const t = useTranslations('motion');
  const rootRef = useRef<HTMLDivElement>(null);
  const irisRef = useRef<HTMLDivElement>(null);
  const windowRef = useRef<HTMLSpanElement>(null);
  const counterRef = useRef<HTMLSpanElement>(null);
  const skipBtnRef = useRef<HTMLButtonElement>(null);
  const stripsRef = useRef<(HTMLDivElement | null)[]>([]);

  const onCompleteRef = useRef(onComplete);
  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  const finishingRef = useRef(false);
  const completedRef = useRef(false);
  const skipFocusedRef = useRef(false);
  const startTimeRef = useRef(0);
  const progressValueRef = useRef(0);
  const progressTweenRef = useRef<gsap.core.Tween | null>(null);
  const exitTimelineRef = useRef<gsap.core.Timeline | null>(null);
  const watchdogTimerRef = useRef<number | null>(null);
  const capTimerRef = useRef<number | null>(null);
  const minDelayTimerRef = useRef<number | null>(null);
  const skipTimerRef = useRef<number | null>(null);

  const clearTimers = useCallback(() => {
    if (watchdogTimerRef.current !== null) {
      window.clearTimeout(watchdogTimerRef.current);
      watchdogTimerRef.current = null;
    }
    if (capTimerRef.current !== null) {
      window.clearTimeout(capTimerRef.current);
      capTimerRef.current = null;
    }
    if (minDelayTimerRef.current !== null) {
      window.clearTimeout(minDelayTimerRef.current);
      minDelayTimerRef.current = null;
    }
    if (skipTimerRef.current !== null) {
      window.clearTimeout(skipTimerRef.current);
      skipTimerRef.current = null;
    }
  }, []);

  const finalizeDomAndExit = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    clearTimers();
    progressTweenRef.current?.kill();
    exitTimelineRef.current?.kill();
    progressTweenRef.current = null;
    exitTimelineRef.current = null;

    try {
      window.sessionStorage.setItem(INTRO_SEEN_STORAGE_KEY, '1');
    } catch {
      // Ignore storage restriction
    }

    onCompleteRef.current();
  }, [clearTimers]);

  const startExit = useCallback(
    (immediate = false) => {
      if (finishingRef.current || completedRef.current) return;
      finishingRef.current = true;

      try {
        window.sessionStorage.setItem(INTRO_SEEN_STORAGE_KEY, '1');
      } catch {
        // Ignore storage restriction
      }

      if (capTimerRef.current !== null) {
        window.clearTimeout(capTimerRef.current);
        capTimerRef.current = null;
      }
      if (minDelayTimerRef.current !== null) {
        window.clearTimeout(minDelayTimerRef.current);
        minDelayTimerRef.current = null;
      }

      if (immediate || !rootRef.current) {
        finalizeDomAndExit();
        return;
      }

      const tl = gsap.timeline({
        onComplete: () => {
          finalizeDomAndExit();
        },
      });
      exitTimelineRef.current = tl;

      if (windowRef.current) {
        tl.to(windowRef.current, {
          opacity: 1,
          scale: 1,
          duration: 0.14,
          ease: MOTION_EASE.gsapExpoOut,
        });
      }

      if (irisRef.current) {
        tl.fromTo(
          irisRef.current,
          {clipPath: 'circle(0% at 50% 56%)', opacity: 0.88},
          {
            clipPath: 'circle(140% at 50% 56%)',
            opacity: 1,
            duration: 0.34,
            ease: MOTION_EASE.gsapExpoOut,
          },
          '-=0.04',
        );
      }

      tl.to(rootRef.current, {
        opacity: 0,
        duration: 0.24,
        ease: MOTION_EASE.gsapPower3Out,
      });
    },
    [finalizeDomAndExit],
  );

  useEffect(() => {
    if (!active) {
      return;
    }

    finishingRef.current = false;
    completedRef.current = false;
    startTimeRef.current = performance.now();

    const applyVisualProgress = (val: number) => {
      progressValueRef.current = val;
      if (counterRef.current) {
        counterRef.current.textContent = String(Math.round(val)).padStart(3, '0');
      }
      const norm = val / 100;
      stripsRef.current.forEach((strip, index) => {
        if (!strip) return;
        const targetScale = BUILDINGS[index].finalScale;
        const staggerFactor = Math.max(0.08, Math.min(1, norm * 1.15 - index * 0.025));
        strip.style.transform = `scaleY(${targetScale * staggerFactor})`;
      });
    };

    if (typeof document !== 'undefined' && document.fonts) {
      void document.fonts.ready.then(() => {
        markFontsReady();
      });
    } else {
      markFontsReady();
    }

    // Poster sits immediately in SSR DOM; verify hero image Readiness in case mount was faster than onLoad.
    const heroImg = document.querySelector<HTMLImageElement>(
      'main img[fetchpriority="high"], main section:first-of-type img',
    );
    if (!heroImg || heroImg.complete) {
      markPosterReady();
    }

    skipTimerRef.current = window.setTimeout(() => {
      if (skipBtnRef.current) {
        skipBtnRef.current.style.opacity = '1';
      }
    }, MOTION_DURATION.introSkipDelayMs);

    capTimerRef.current = window.setTimeout(() => {
      applyVisualProgress(100);
      startExit(false);
    }, MOTION_DURATION.introCapMs);

    // Independent JS safety-net outside GSAP ticker so intro can never freeze.
    watchdogTimerRef.current = window.setTimeout(() => {
      if (completedRef.current) return;
      console.error('intro watchdog');
      document.documentElement.dataset.watchdog = 'intro';
      document.documentElement.dataset.motion = 'idle';
      finalizeDomAndExit();
    }, MOTION_DURATION.introWatchdogMs);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        startExit(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);

    const progressObj = {value: progressValueRef.current};

    const syncProgress = () => {
      if (finishingRef.current || completedRef.current) return;
      const snap = getLoadingSnapshot();
      // Fonts + poster readiness already equals 100% intro progress because lazy WebGL mounts post-idle.
      const baseProgress = computeCombinedProgress({...snap, scenePercent: 100});
      const target = snap.fontsReady && snap.posterReady ? 100 : baseProgress;

      progressTweenRef.current?.kill();
      progressTweenRef.current = gsap.to(progressObj, {
        value: target,
        duration: 0.28,
        ease: MOTION_EASE.gsapPower3Out,
        onUpdate: () => {
          applyVisualProgress(progressObj.value);
        },
        onComplete: () => {
          if (target >= 100 && !skipFocusedRef.current && !finishingRef.current) {
            const elapsed = performance.now() - startTimeRef.current;
            const remaining = Math.max(0, MOTION_DURATION.introMinMs - elapsed);
            minDelayTimerRef.current = window.setTimeout(() => {
              if (!skipFocusedRef.current) {
                startExit(false);
              } else {
                startExit(false);
              }
            }, remaining);
          }
        },
      });
    };

    const unsubscribe = subscribeLoading(syncProgress);
    syncProgress();

    return () => {
      clearTimers();
      progressTweenRef.current?.kill();
      exitTimelineRef.current?.kill();
      progressTweenRef.current = null;
      exitTimelineRef.current = null;
      window.removeEventListener('keydown', onKeyDown);
      unsubscribe();
    };
  }, [active, clearTimers, finalizeDomAndExit, startExit]);

  if (!active) {
    return null;
  }

  return (
    <div
      ref={rootRef}
      role="dialog"
      aria-modal="false"
      aria-label={t('introLabel')}
      className="fixed inset-0 z-[80] flex flex-col justify-between bg-ink px-6 py-8 text-paper select-none"
    >
      <div className="flex items-center justify-between">
        <span
          ref={counterRef}
          className="font-display text-heading font-normal tracking-tight text-stone tabular-nums"
        >
          {String(0).padStart(3, '0')}
        </span>

        <button
          ref={skipBtnRef}
          type="button"
          style={{opacity: 0}}
          onFocus={() => {
            skipFocusedRef.current = true;
          }}
          onBlur={() => {
            skipFocusedRef.current = false;
          }}
          onClick={() => startExit(true)}
          className="cursor-pointer rounded-sm border border-paper/30 px-3 py-1.5 text-small text-paper transition-[opacity,border-color,color] duration-200 hover:border-amber hover:text-amber"
        >
          {t('skipIntro')}
        </button>
      </div>

      {/* 9-strip procedural architectural skyline with lit center window */}
      <div
        aria-hidden="true"
        className="mx-auto flex h-56 w-full max-w-3xl items-end justify-center gap-2 sm:h-72 sm:gap-3"
      >
        {BUILDINGS.map((b, idx) => {
          const isCenter = idx === 4;
          return (
            <div
              key={idx}
              ref={(el) => {
                stripsRef.current[idx] = el;
              }}
              style={{
                transformOrigin: 'bottom center',
                transform: 'scaleY(0.06)',
                clipPath: b.gable
                  ? 'polygon(0 14%, 50% 0, 100% 14%, 100% 100%, 0 100%)'
                  : undefined,
              }}
              className={`relative flex-1 ${b.tone} h-full rounded-t-xs will-change-transform`}
            >
              {isCenter ? (
                <span
                  ref={windowRef}
                  style={{opacity: 0, transform: 'scale(0.8)'}}
                  className="absolute top-1/3 left-1/2 h-8 w-5 -translate-x-1/2 rounded-[1px] bg-amber shadow-[0_0_24px_rgba(233,162,59,0.55)]"
                />
              ) : null}
            </div>
          );
        })}
      </div>

      <div aria-hidden="true" className="h-4" />

      {/* Circular amber iris expansion triggered upon completion */}
      <div
        ref={irisRef}
        aria-hidden="true"
        style={{clipPath: 'circle(0% at 50% 56%)', opacity: 0}}
        className="pointer-events-none fixed inset-0 bg-amber"
      />
    </div>
  );
}
