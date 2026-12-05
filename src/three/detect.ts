/**
 * Synchronous pre-canvas WebGL capability and quality tier detector.
 *
 * Strictly avoids importing `three`, `@react-three/fiber`, or `@react-three/drei`
 * so `low`-tier devices, `prefers-reduced-motion`, and initial SSR hydration never
 * pull WebGL libraries into the initial bundle.
 */

export type QualityTier = 'low' | 'med' | 'high';

export function readQualityOverride(): QualityTier | null {
  if (typeof window === 'undefined') return null;

  try {
    const param = new URLSearchParams(window.location.search).get('quality');
    if (param === 'low' || param === 'med' || param === 'high') {
      return param;
    }
  } catch {
    return null;
  }

  return null;
}

export function hasWebGL2Support(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return false;
  }

  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2', {
      failIfMajorPerformanceCaveat: false,
      powerPreference: 'default',
    });
    if (!gl) return false;

    const ext = gl.getExtension('WEBGL_lose_context');
    if (ext && typeof gl.getParameter === 'function') {
      const renderer = String(gl.getParameter(gl.RENDERER) || '');
      if (!renderer) {
        return true;
      }
    }
    return true;
  } catch {
    return false;
  }
}

export function hasSaveDataEnabled(): boolean {
  if (typeof navigator === 'undefined') return false;
  const conn = (navigator as Navigator & {connection?: {saveData?: boolean}}).connection;
  return Boolean(conn?.saveData);
}

/**
 * Computes initial quality tier before any R3F chunk downloads.
 * Inside the lazy 3D wrapper, `useDetectGPU` and `PerformanceMonitor` refine
 * or step down `med`/`high` at runtime without touching the main bundle.
 */
export function detectInitialQualityTier(forced: QualityTier | 'auto' = 'auto'): QualityTier {
  const urlOverride = readQualityOverride();
  if (urlOverride) {
    return urlOverride;
  }

  if (forced !== 'auto') {
    return forced;
  }

  if (typeof window === 'undefined') {
    return 'low';
  }

  if (hasSaveDataEnabled() || !hasWebGL2Support()) {
    return 'low';
  }

  const width = window.innerWidth;
  const cores = navigator.hardwareConcurrency ?? 4;
  const memory = (navigator as Navigator & {deviceMemory?: number}).deviceMemory ?? 4;

  // Low tier on save-data or very weak mobile hardware.
  if (cores <= 2 && memory <= 2) {
    return 'low';
  }

  // Medium tier for mobile viewports or constrained laptops.
  if (width < 768 || cores <= 4 || memory <= 4) {
    return 'med';
  }

  return 'high';
}

export function getTierDprMax(tier: QualityTier): number {
  if (tier === 'high') return 1.75;
  if (tier === 'med') return 1.25;
  return 1;
}
