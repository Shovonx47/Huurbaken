'use client';

import Lenis from 'lenis';
import {MotionConfig} from 'motion/react';
import {useLocale, useTranslations} from 'next-intl';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';

import {CustomCursor} from '@/components/transitions/CustomCursor';
import {LoadingIntro} from '@/components/transitions/LoadingIntro';
import {ScrollProgressBar} from '@/components/transitions/ScrollProgressBar';
import {
  TransitionOverlay,
  type TransitionOverlayHandle,
} from '@/components/transitions/TransitionOverlay';
import {ROUTES, type Locale, type RouteKey} from '@/i18n/config';
import {usePathname as useRawPathname} from '@/i18n/raw-navigation';
import {ensureGsapRegistered, gsap, ScrollTrigger} from '@/motion/gsap-setup';
import {reportSceneProgress} from '@/motion/loading-bus';
import {
  INTRO_SEEN_STORAGE_KEY,
  readStoredReducedMotion,
  writeStoredReducedMotion,
} from '@/motion/reduced-motion';
import {MOTION_DURATION} from '@/motion/tokens';
import {
  detectInitialQualityTier,
  hasSaveDataEnabled,
  readQualityOverride,
  type QualityTier,
} from '@/three/detect';

export type MotionState = 'idle' | 'intro' | 'transition';

type NavigateOptions = {
  routeKey: RouteKey;
  targetPath: string;
  isLanguageSwitch: boolean;
  perform: () => void;
};

type MotionContextValue = {
  reducedMotion: boolean;
  userReducedMotion: boolean | null;
  setUserReducedMotion: (next: boolean) => void;
  qualityTier: QualityTier;
  forcedQuality: QualityTier | 'auto';
  setForcedQuality: (next: QualityTier | 'auto') => void;
  stepDownQuality: () => void;
  showStats: boolean;
  setShowStats: (next: boolean) => void;
  motionState: MotionState;
  introCompletedVersion: number;
  replayIntro: () => void;
  previewTransition: (kind: 'route' | 'language') => void;
  stopScroll: () => void;
  startScroll: () => void;
  scrollToTop: () => void;
  navigateWithTransition: (opts: NavigateOptions) => void;
};

const MotionContext = createContext<MotionContextValue | null>(null);

ensureGsapRegistered();

function subscribeOsReduced(cb: () => void) {
  const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  mq.addEventListener('change', cb);
  return () => mq.removeEventListener('change', cb);
}

function getOsReducedSnapshot() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function routePathToKey(pathname: string): RouteKey {
  const clean = pathname.split('?')[0].split('#')[0] || '/';
  for (const [key, value] of Object.entries(ROUTES) as [RouteKey, string][]) {
    if (value === clean) {
      return key;
    }
  }
  return 'home';
}

/**
 * Waits ONLY for a new route's primary above-the-fold LCP image or poster to decode
 * after DOM commit, bounded cleanly by `Promise.race` with `timeoutMs` (700 ms max).
 * Never waits for WebGL scenes, lazy 3D chunks, offscreen images, or the loading bus.
 */
function waitForLcpPosterOrImage(timeoutMs = MOTION_DURATION.lcpDecodeTimeoutMs): Promise<void> {
  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      resolve();
    };

    const capTimer = window.setTimeout(finish, timeoutMs);

    requestAnimationFrame(() => {
      if (settled) return;
      const primaryImg = document.querySelector<HTMLImageElement>(
        'main img[fetchpriority="high"], main section:first-of-type img, main img',
      );
      if (!primaryImg || primaryImg.complete || typeof primaryImg.decode !== 'function') {
        window.clearTimeout(capTimer);
        finish();
        return;
      }

      Promise.race([
        primaryImg.decode().catch(() => undefined),
        new Promise<void>((r) => window.setTimeout(r, timeoutMs)),
      ]).finally(() => {
        window.clearTimeout(capTimer);
        finish();
      });
    });
  });
}

type NavTraceEntry = {
  from: string;
  to: string;
  exitStartMs: number;
  routerPushMs?: number;
  routeCommittedMs?: number;
  posterDecodedMs?: number;
  enterStartMs?: number;
  enterEndMs?: number;
  watchdogFired?: boolean;
};

const NAV_ARRIVAL_KEY = 'huurbaken-nav-arrival';

type TraceWindow = Window & {
  __hbNavTraces?: NavTraceEntry[];
  __hbActiveTrace?: NavTraceEntry;
  __hbGsapDebug?: () => unknown;
};

function focusMainHeading() {
  const h1 = document.querySelector('main h1, h1');
  if (h1 instanceof HTMLElement) {
    if (!h1.hasAttribute('tabindex')) {
      h1.setAttribute('tabindex', '-1');
    }
    h1.focus({preventScroll: true});
  }
}

export function MotionProvider({children}: {children: ReactNode}) {
  const locale = useLocale() as Locale;
  const pathname = useRawPathname();
  const tTitles = useTranslations('motion.routeTitles');
  const tMotion = useTranslations('motion');

  const osReduced = useSyncExternalStore(subscribeOsReduced, getOsReducedSnapshot, () => false);
  const [userReducedMotion, setUserReducedState] = useState<boolean | null>(null);
  const [forcedQuality, setForcedQuality] = useState<QualityTier | 'auto'>('auto');
  const [detectedQuality, setDetectedQuality] = useState<QualityTier>('low');
  const [showStats, setShowStats] = useState(false);

  const [motionState, setMotionState] = useState<MotionState>('idle');
  const [introActive, setIntroActive] = useState(false);
  const [introRunId, setIntroRunId] = useState(0);
  const [introCompletedVersion, setIntroCompletedVersion] = useState(0);
  const [transitionMode, setTransitionMode] = useState<'idle' | 'route' | 'language'>('idle');
  const [transitionTitle, setTransitionTitle] = useState('');
  const [announcement, setAnnouncement] = useState('');

  const lenisRef = useRef<Lenis | null>(null);
  const overlayRef = useRef<TransitionOverlayHandle | null>(null);
  const navTokenRef = useRef(0);
  const pendingNavRef = useRef<{
    token: number;
    isLanguageSwitch: boolean;
    routeKey: RouteKey;
  } | null>(null);
  const watchdogRef = useRef<number | null>(null);
  const popstateRef = useRef(false);
  const initialMountRef = useRef(true);

  const reducedMotion = userReducedMotion ?? osReduced;

  const qualityTier: QualityTier = useMemo(() => {
    if (reducedMotion) return 'low';
    if (forcedQuality !== 'auto') return forcedQuality;
    return detectedQuality;
  }, [reducedMotion, forcedQuality, detectedQuality]);

  const showIntro = introActive && !reducedMotion;

  // Hydrate stored user overrides & initial hardware tier safely outside synchronous render.
  useEffect(() => {
    if (typeof window === 'undefined') return;

    queueMicrotask(() => {
      const stored = readStoredReducedMotion();
      if (stored !== null) {
        setUserReducedState(stored);
      }

      const urlQuality = readQualityOverride();
      if (urlQuality) {
        setForcedQuality(urlQuality);
      }

      const initialTier = detectInitialQualityTier(urlQuality ?? 'auto');
      setDetectedQuality(initialTier);
      if (initialTier === 'low' || stored === true || (stored === null && osReduced)) {
        reportSceneProgress(100);
      }

      const params = new URLSearchParams(window.location.search);
      const forceIntro = params.get('intro') === '1';
      const isCapture = params.get('capture') === '1';
      const isHome = pathname === ROUTES.home;
      const seen = (() => {
        try {
          return window.sessionStorage.getItem(INTRO_SEEN_STORAGE_KEY) === '1';
        } catch {
          return false;
        }
      })();
      const effectiveReduced = stored ?? osReduced;
      const eligible =
        !effectiveReduced &&
        !hasSaveDataEnabled() &&
        (!isCapture || forceIntro) &&
        (forceIntro || (isHome && !seen && initialTier !== 'low'));

      if (eligible && (initialTier !== 'low' || forceIntro)) {
        if (initialTier === 'low') {
          reportSceneProgress(100);
        }
        document.documentElement.dataset.motion = 'intro';
        setIntroRunId((n) => n + 1);
        setMotionState('intro');
        setIntroActive(true);
      } else {
        document.documentElement.dataset.motion = 'idle';
      }
    });
    // Only evaluate initial page-entry intro once after mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setUserReducedMotion = useCallback((next: boolean) => {
    setUserReducedState(next);
    writeStoredReducedMotion(next);
    if (next) {
      setIntroActive(false);
      setTransitionMode('idle');
      setMotionState('idle');
    }
  }, []);

  const stepDownQuality = useCallback(() => {
    setDetectedQuality((prev) => {
      if (prev === 'high') return 'med';
      if (prev === 'med') return 'low';
      return 'low';
    });
  }, []);

  // Keep <html data-motion="..."> and <html data-reduced-motion="..."> synchronized for checks.
  useEffect(() => {
    document.documentElement.dataset.motion = showIntro ? 'intro' : motionState;
    (window as TraceWindow).__hbGsapDebug = () => ({
      tickerFrame: gsap.ticker.frame,
      tickerTime: +gsap.ticker.time.toFixed(3),
      globalTime: +gsap.globalTimeline.time().toFixed(3),
      globalPaused: gsap.globalTimeline.paused(),
      childrenCount: gsap.globalTimeline.getChildren(false, true, true).length,
      listenersCount: (gsap.ticker as unknown as {_listeners?: unknown[]})._listeners?.length ?? -1,
      listenersNames: (
        (gsap.ticker as unknown as {_listeners?: Array<{name?: string; toString?: () => string}>})
          ._listeners ?? []
      ).map((fn) => fn.name || String(fn).slice(0, 60)),
      qualityTier,
      motionState,
      showIntro,
    });
  }, [motionState, showIntro, qualityTier]);

  useEffect(() => {
    document.documentElement.dataset.reducedMotion = reducedMotion ? 'true' : 'false';
  }, [reducedMotion]);

  // Sync Lenis + ScrollTrigger strictly on non-touch fine pointers without reduced motion.
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const isFinePointer = window.matchMedia('(pointer: fine)').matches;
    if (reducedMotion || !isFinePointer) {
      lenisRef.current?.destroy();
      lenisRef.current = null;
      return;
    }

    const lenis = new Lenis({
      duration: 1.15,
      smoothWheel: true,
    });
    lenisRef.current = lenis;

    lenis.on('scroll', ScrollTrigger.update);

    const tick = (time: number) => {
      lenis.raf(time * 1000);
    };

    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tick);
      lenis.off('scroll', ScrollTrigger.update);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [reducedMotion]);

  useEffect(() => {
    const onPopState = () => {
      popstateRef.current = true;
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const stopScroll = useCallback(() => {
    lenisRef.current?.stop();
  }, []);

  const startScroll = useCallback(() => {
    lenisRef.current?.start();
  }, []);

  const scrollToTop = useCallback(() => {
    if (lenisRef.current) {
      lenisRef.current.scrollTo(0, {immediate: true});
    } else if (typeof window !== 'undefined') {
      window.scrollTo(0, 0);
    }
  }, []);

  const clearWatchdog = useCallback(() => {
    if (watchdogRef.current !== null) {
      window.clearTimeout(watchdogRef.current);
      watchdogRef.current = null;
    }
  }, []);

  // Commit phase when pathname/locale updates after navigation, cross-locale mount, or back/forward.
  useEffect(() => {
    const routeKey = routePathToKey(pathname);
    const resolvedTitle = tTitles(routeKey);

    if (initialMountRef.current) {
      initialMountRef.current = false;
      let arrival: {isLanguageSwitch?: boolean} | null = null;
      try {
        const raw = window.sessionStorage.getItem(NAV_ARRIVAL_KEY);
        if (raw) {
          window.sessionStorage.removeItem(NAV_ARRIVAL_KEY);
          arrival = JSON.parse(raw) as {isLanguageSwitch?: boolean};
        }
      } catch {
        arrival = null;
      }

      if (arrival) {
        const finishCrossLocaleMount = async () => {
          scrollToTop();
          if (!reducedMotion && overlayRef.current && arrival.isLanguageSwitch) {
            setTransitionMode('language');
            setMotionState('transition');
            document.documentElement.dataset.motion = 'transition';
            await overlayRef.current.playLanguageCrossfadeIn();
          }
          document.documentElement.dataset.motion = 'idle';
          setTransitionMode('idle');
          setMotionState('idle');
          setAnnouncement(tMotion('announceRoute', {title: resolvedTitle}));
          focusMainHeading();
          ScrollTrigger.refresh();
        };
        void finishCrossLocaleMount();
      }
      return;
    }

    const pending = pendingNavRef.current;

    if (pending && pending.token === navTokenRef.current) {
      pendingNavRef.current = null;
      clearWatchdog();

      if (reducedMotion) {
        queueMicrotask(() => {
          scrollToTop();
          overlayRef.current?.cancelAndClear();
          document.documentElement.dataset.motion = 'idle';
          setTransitionMode('idle');
          setMotionState('idle');
          setAnnouncement(tMotion('announceRoute', {title: resolvedTitle}));
          focusMainHeading();
          ScrollTrigger.refresh();
        });
        return;
      }

      const finishRouteArrival = async () => {
        const trace = (window as TraceWindow).__hbActiveTrace;
        if (trace) {
          trace.routeCommittedMs = +(performance.now() - trace.exitStartMs).toFixed(1);
        }
        scrollToTop();
        await waitForLcpPosterOrImage(MOTION_DURATION.lcpDecodeTimeoutMs);
        const nowAfterDecode = performance.now();
        if (trace) {
          trace.posterDecodedMs = +(nowAfterDecode - trace.exitStartMs).toFixed(1);
          trace.enterStartMs = trace.posterDecodedMs;
        }

        if (overlayRef.current) {
          if (pending.isLanguageSwitch) {
            await overlayRef.current.playLanguageCrossfadeIn();
          } else {
            await overlayRef.current.playRouteEnter();
          }
        }

        if (trace) {
          trace.enterEndMs = +(performance.now() - trace.exitStartMs).toFixed(1);
          (window as TraceWindow).__hbActiveTrace = undefined;
        }
        document.documentElement.dataset.motion = 'idle';
        setTransitionMode('idle');
        setMotionState('idle');
        setAnnouncement(tMotion('announceRoute', {title: resolvedTitle}));
        focusMainHeading();
        ScrollTrigger.refresh();
      };

      void finishRouteArrival();
      return;
    }

    if (popstateRef.current) {
      popstateRef.current = false;
      const runPopEnter = async () => {
        await waitForLcpPosterOrImage(MOTION_DURATION.lcpDecodeTimeoutMs);
        if (!reducedMotion && overlayRef.current) {
          document.documentElement.dataset.motion = 'transition';
          setTransitionMode('language');
          setMotionState('transition');
          await overlayRef.current.playLanguageCrossfadeIn();
        }
        document.documentElement.dataset.motion = 'idle';
        setTransitionMode('idle');
        setMotionState('idle');
        setAnnouncement(tMotion('announceRoute', {title: resolvedTitle}));
        focusMainHeading();
        ScrollTrigger.refresh();
      };
      void runPopEnter();
    }
  }, [pathname, locale, reducedMotion, clearWatchdog, scrollToTop, tTitles, tMotion]);

  const navigateWithTransition = useCallback(
    ({routeKey, targetPath, isLanguageSwitch, perform}: NavigateOptions) => {
      clearWatchdog();
      const token = navTokenRef.current + 1;
      navTokenRef.current = token;

      const label = tTitles(routeKey);
      pendingNavRef.current = {token, isLanguageSwitch, routeKey};

      if (isLanguageSwitch) {
        try {
          window.sessionStorage.setItem(NAV_ARRIVAL_KEY, JSON.stringify({isLanguageSwitch: true}));
        } catch {
          // Ignore storage restriction
        }
      }

      if (reducedMotion || !overlayRef.current) {
        perform();
        return;
      }

      document.documentElement.dataset.motion = 'transition';
      setTransitionTitle(label);
      setTransitionMode(isLanguageSwitch ? 'language' : 'route');
      setMotionState('transition');

      const win = window as TraceWindow;
      const trace: NavTraceEntry = {
        from: pathname,
        to: targetPath,
        exitStartMs: performance.now(),
      };
      win.__hbNavTraces = win.__hbNavTraces ?? [];
      win.__hbNavTraces.push(trace);
      win.__hbActiveTrace = trace;

      watchdogRef.current = window.setTimeout(() => {
        if (navTokenRef.current === token) {
          console.error('transition watchdog');
          document.documentElement.dataset.watchdog = 'transition';
          trace.watchdogFired = true;
          pendingNavRef.current = null;
          overlayRef.current?.cancelAndClear();
          document.documentElement.dataset.motion = 'idle';
          setTransitionMode('idle');
          setMotionState('idle');
        }
      }, MOTION_DURATION.transitionWatchdogMs);

      trace.routerPushMs = +(performance.now() - trace.exitStartMs).toFixed(1);
      perform();

      if (isLanguageSwitch) {
        void overlayRef.current.playLanguageCrossfadeOut();
      } else {
        void overlayRef.current.playRouteExit(label);
      }
    },
    [clearWatchdog, pathname, reducedMotion, tTitles],
  );

  const replayIntro = useCallback(() => {
    if (reducedMotion) return;
    reportSceneProgress(100);
    setIntroRunId((n) => n + 1);
    setMotionState('intro');
    setIntroActive(true);
  }, [reducedMotion]);

  const previewTransition = useCallback(
    (kind: 'route' | 'language') => {
      if (reducedMotion || !overlayRef.current) return;
      const currentKey = routePathToKey(pathname);
      const label = tTitles(currentKey);
      setTransitionTitle(label);
      setTransitionMode(kind);
      setMotionState('transition');

      const run = async () => {
        if (kind === 'language') {
          await overlayRef.current?.playLanguageCrossfadeOut();
          await overlayRef.current?.playLanguageCrossfadeIn();
        } else {
          await overlayRef.current?.playRouteExit(label);
          await overlayRef.current?.playRouteEnter();
        }
        setTransitionMode('idle');
        setMotionState('idle');
      };

      void run();
    },
    [pathname, reducedMotion, tTitles],
  );

  const handleIntroComplete = useCallback(() => {
    document.documentElement.dataset.motion = 'idle';
    setIntroActive(false);
    setMotionState('idle');
    setIntroCompletedVersion((v) => v + 1);
    requestAnimationFrame(() => {
      ScrollTrigger.refresh();
    });
  }, []);

  const value = useMemo<MotionContextValue>(
    () => ({
      reducedMotion,
      userReducedMotion,
      setUserReducedMotion,
      qualityTier,
      forcedQuality,
      setForcedQuality,
      stepDownQuality,
      showStats,
      setShowStats,
      motionState: showIntro ? 'intro' : motionState,
      introCompletedVersion,
      replayIntro,
      previewTransition,
      stopScroll,
      startScroll,
      scrollToTop,
      navigateWithTransition,
    }),
    [
      reducedMotion,
      userReducedMotion,
      setUserReducedMotion,
      qualityTier,
      forcedQuality,
      stepDownQuality,
      showStats,
      motionState,
      showIntro,
      introCompletedVersion,
      replayIntro,
      previewTransition,
      stopScroll,
      startScroll,
      scrollToTop,
      navigateWithTransition,
    ],
  );

  return (
    <MotionContext.Provider value={value}>
      <MotionConfig reducedMotion={reducedMotion ? 'user' : 'never'}>
        <ScrollProgressBar />
        <CustomCursor />
        {children}
        <TransitionOverlay handleRef={overlayRef} title={transitionTitle} mode={transitionMode} />
        {showIntro ? (
          <LoadingIntro key={introRunId} active onComplete={handleIntroComplete} />
        ) : null}
        <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
          {announcement}
        </div>
      </MotionConfig>
    </MotionContext.Provider>
  );
}

export function useMotion(): MotionContextValue {
  const ctx = useContext(MotionContext);
  if (!ctx) {
    throw new Error('useMotion must be used inside MotionProvider.');
  }
  return ctx;
}
