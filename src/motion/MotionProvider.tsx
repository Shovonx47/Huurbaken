'use client';

import Lenis from 'lenis';
import {MotionConfig} from 'motion/react';
import {useTranslations} from 'next-intl';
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
import {ROUTES, type RouteKey} from '@/i18n/config';
import {usePathname as useRawPathname} from '@/i18n/raw-navigation';
import {ensureGsapRegistered, gsap, ScrollTrigger} from '@/motion/gsap-setup';
import {reportSceneProgress} from '@/motion/loading-bus';
import {
  INTRO_SEEN_STORAGE_KEY,
  readStoredReducedMotion,
  writeStoredReducedMotion,
} from '@/motion/reduced-motion';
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
  const [announcement, setAnnouncement] = useState('');

  const lenisRef = useRef<Lenis | null>(null);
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

  useEffect(() => {
    document.documentElement.dataset.motion = showIntro ? 'intro' : motionState;
  }, [motionState, showIntro]);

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

  // After an internal navigation commits: reset scroll, announce and focus the new heading.
  useEffect(() => {
    if (initialMountRef.current) {
      initialMountRef.current = false;
      return;
    }

    const routeKey = routePathToKey(pathname);
    scrollToTop();
    setAnnouncement(tMotion('announceRoute', {title: tTitles(routeKey)}));
    focusMainHeading();
    ScrollTrigger.refresh();
  }, [pathname, scrollToTop, tTitles, tMotion]);

  const navigateWithTransition = useCallback(({perform}: NavigateOptions) => {
    perform();
  }, []);

  const replayIntro = useCallback(() => {
    if (reducedMotion) return;
    reportSceneProgress(100);
    setIntroRunId((n) => n + 1);
    setMotionState('intro');
    setIntroActive(true);
  }, [reducedMotion]);

  // Kept as a no-op: the motion lab's route preview buttons no longer animate anything.
  const previewTransition = useCallback(() => {}, []);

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
