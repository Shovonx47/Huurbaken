'use client';

import {Component, type ReactNode, useCallback, useEffect, useId, useRef, useState} from 'react';

import {useMotion} from '@/motion/MotionProvider';
import {acquireWebGLContext} from '@/three/context-registry';
import {readQualityOverride, type QualityTier} from '@/three/detect';

type ErrorBoundaryState = {hasError: boolean};

class WebGLErrorBoundary extends Component<
  {children: ReactNode; onError: () => void},
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = {hasError: false};

  static getDerivedStateFromError(): ErrorBoundaryState {
    return {hasError: true};
  }

  componentDidCatch() {
    this.props.onError();
  }

  render() {
    if (this.state.hasError) {
      return null;
    }
    return this.props.children;
  }
}

type SceneFrameProps = {
  id: string;
  minimumTier?: QualityTier;
  className?: string;
  poster: ReactNode;
  children: (opts: {
    tier: QualityTier;
    frameloop: 'always' | 'demand' | 'never';
    captureMode: boolean;
    contextLost: boolean;
    onContextLost: () => void;
    onContextRestored: () => void;
    onReady: () => void;
  }) => ReactNode;
};

const TIER_RANK: Record<QualityTier, number> = {
  low: 0,
  med: 1,
  high: 2,
};

/**
 * Orchestrates static SSR poster -> post-LCP lazy WebGL canvas lifecycle:
 * - Never mounts until `<html data-motion>` is `'idle'` plus `requestIdleCallback`
 * - Pauses existing canvases (`frameloop="never"`) during intro & transitions
 * - Unmounts WebGL context when scrolled outside rootMargin so <= 2 live contexts exist
 * - Keeps lost `<Canvas>` mounted during `webglcontextlost` so `webglcontextrestored` recovers cleanly
 */
export function SceneFrame({
  id,
  minimumTier = 'med',
  className,
  poster,
  children,
}: SceneFrameProps) {
  const {reducedMotion, qualityTier, motionState} = useMotion();
  const wrapRef = useRef<HTMLDivElement>(null);
  const instanceTag = useId();

  const [idleReady, setIdleReady] = useState(false);
  const [inMargin, setInMargin] = useState(false);
  const [inView, setInView] = useState(false);
  const [tabVisible, setTabVisible] = useState(true);
  const [contextLost, setContextLost] = useState(false);
  const [mountError, setMountError] = useState(false);
  const [evicted, setEvicted] = useState(false);
  const [readyToken, setReadyToken] = useState<string | null>(null);
  const [captureMode, setCaptureMode] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    queueMicrotask(() => {
      setCaptureMode(new URLSearchParams(window.location.search).get('capture') === '1');
    });
  }, []);

  // Strict sequencing: wait until motionState === 'idle' AND requestIdleCallback before mounting WebGL.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (motionState !== 'idle') return;

    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: {timeout: number}) => number;
      cancelIdleCallback?: (handle: number) => void;
    };

    if (typeof w.requestIdleCallback === 'function') {
      const handle = w.requestIdleCallback(() => setIdleReady(true), {timeout: 350});
      return () => w.cancelIdleCallback?.(handle);
    }

    const timer = window.setTimeout(() => setIdleReady(true), 120);
    return () => window.clearTimeout(timer);
  }, [motionState]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const onVis = () => setTabVisible(document.visibilityState === 'visible');
    queueMicrotask(onVis);
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;

    const mountObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        setInMargin(entry.isIntersecting);
        if (entry.isIntersecting) setEvicted(false);
      },
      {rootMargin: '240px 0px'},
    );

    const viewObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        setInView(entry.isIntersecting);
      },
      {threshold: 0.02},
    );

    mountObserver.observe(el);
    viewObserver.observe(el);

    return () => {
      mountObserver.disconnect();
      viewObserver.disconnect();
    };
  }, []);

  const tierEligible = TIER_RANK[qualityTier] >= TIER_RANK[minimumTier];
  const urlOverride = readQualityOverride();
  const wantsCanvas =
    (idleReady || (captureMode && Boolean(urlOverride))) &&
    !reducedMotion &&
    tierEligible &&
    inMargin &&
    !evicted &&
    !mountError;

  const activeSessionToken = wantsCanvas ? `${instanceTag}-${qualityTier}` : null;

  useEffect(() => {
    if (!wantsCanvas) {
      return;
    }

    const release = acquireWebGLContext(id, () => {
      setEvicted(true);
    });

    return () => {
      release();
    };
  }, [wantsCanvas, id]);

  const handleContextLost = useCallback(() => {
    setContextLost(true);
  }, []);

  const handleContextRestored = useCallback(() => {
    setContextLost(false);
    setReadyToken(`${instanceTag}-${qualityTier}`);
  }, [instanceTag, qualityTier]);

  const handleReady = useCallback(() => {
    setReadyToken(`${instanceTag}-${qualityTier}`);
  }, [instanceTag, qualityTier]);

  const canvasReady = Boolean(activeSessionToken && readyToken === activeSessionToken);
  const showLiveScene = wantsCanvas && canvasReady && !contextLost;
  const computedFrameloop: 'always' | 'demand' | 'never' =
    motionState !== 'idle'
      ? 'never'
      : inView && tabVisible && !contextLost && !captureMode
        ? 'always'
        : 'demand';

  return (
    <div ref={wrapRef} data-scene={showLiveScene ? 'live' : 'poster'} className={className}>
      <div className={captureMode && showLiveScene ? 'h-full w-full opacity-0' : 'h-full w-full'}>
        {poster}
      </div>
      {wantsCanvas ? (
        <div
          aria-hidden="true"
          className={`absolute inset-0 ${captureMode ? '' : 'transition-opacity duration-500 ease-brand'} ${
            showLiveScene ? 'opacity-100' : 'pointer-events-none opacity-0'
          }`}
        >
          <WebGLErrorBoundary onError={() => setMountError(true)}>
            {children({
              tier: qualityTier,
              frameloop: computedFrameloop,
              captureMode,
              contextLost,
              onContextLost: handleContextLost,
              onContextRestored: handleContextRestored,
              onReady: handleReady,
            })}
          </WebGLErrorBoundary>
        </div>
      ) : null}
    </div>
  );
}
