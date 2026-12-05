'use client';

import {PerformanceMonitor, Stats, useDetectGPU, useProgress} from '@react-three/drei';
import {useFrame, useThree} from '@react-three/fiber';
import {Suspense, useEffect, useRef} from 'react';

import {reportSceneProgress} from '@/motion/loading-bus';
import {useMotion} from '@/motion/MotionProvider';
import {reportRendererMemory} from '@/three/context-registry';

function GpuTierProbe({onLowDetected}: {onLowDetected: () => void}) {
  const gpu = useDetectGPU({
    failIfMajorPerformanceCaveat: false,
    override: {
      // Empty benchmark table avoids runtime CDN fetches while retaining renderer blocklist checks.
      loadBenchmarks: async () => ['4.0.0'] as never,
    },
  });

  useEffect(() => {
    if (gpu.tier === 0 && gpu.type === 'WEBGL_UNSUPPORTED') {
      onLowDetected();
    }
  }, [gpu.tier, gpu.type, onLowDetected]);

  return null;
}

type QualityControllerProps = {
  sceneId: string;
  forcedUrlOverride: boolean;
  onStepDown: () => void;
};

/**
 * Lives strictly inside the lazy R3F `<Canvas>` chunk so `drei`'s `useDetectGPU`,
 * `PerformanceMonitor`, `useProgress`, and dev-only `Stats` stay out of the main bundle.
 */
export function QualityController({
  sceneId,
  forcedUrlOverride,
  onStepDown,
}: QualityControllerProps) {
  const {gl} = useThree();
  const {showStats} = useMotion();
  const {progress, active} = useProgress();
  const frameCounterRef = useRef(0);

  // Feed real asset loading progress into the shared intro progress bus.
  useEffect(() => {
    if (!active && progress === 0) {
      reportSceneProgress(100);
      return;
    }
    reportSceneProgress(active ? Math.max(15, progress) : 100);
  }, [active, progress]);

  // Expose live renderer geometry/texture telemetry on `window.__huurbakenWebGL`.
  useEffect(() => {
    reportRendererMemory(sceneId, gl.info.memory.geometries, gl.info.memory.textures);
    return () => {
      reportRendererMemory(sceneId, gl.info.memory.geometries, gl.info.memory.textures);
    };
  }, [gl, sceneId]);

  useFrame(() => {
    frameCounterRef.current += 1;
    if (frameCounterRef.current % 30 === 0) {
      reportRendererMemory(sceneId, gl.info.memory.geometries, gl.info.memory.textures);
    }
  });

  return (
    <>
      {/* Isolate drei's useDetectGPU Suspense promise so sibling meshes and EffectComposer never suspend. */}
      <Suspense fallback={null}>
        <GpuTierProbe onLowDetected={() => (!forcedUrlOverride ? onStepDown() : undefined)} />
      </Suspense>
      <PerformanceMonitor
        bounds={() => [32, 60]}
        flipflops={2}
        onDecline={() => {
          if (!forcedUrlOverride) {
            onStepDown();
          }
        }}
      />
      {process.env.NODE_ENV !== 'production' && showStats ? <Stats /> : null}
    </>
  );
}
