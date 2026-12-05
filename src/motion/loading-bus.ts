/**
 * Tiny non-Three progress bridge so `LoadingIntro` reads real asset readiness
 * (fonts, hero poster, lazy 3D scene) without importing `@react-three/drei` or
 * `three` into the initial route JS bundle.
 */

type Listener = (snapshot: LoadingSnapshot) => void;

export type LoadingSnapshot = {
  fontsReady: boolean;
  posterReady: boolean;
  scenePercent: number;
};

let state: LoadingSnapshot = {
  fontsReady: false,
  posterReady: false,
  scenePercent: 0,
};

const listeners = new Set<Listener>();

function emit() {
  for (const listener of listeners) {
    listener(state);
  }
}

export function getLoadingSnapshot(): LoadingSnapshot {
  return state;
}

export function subscribeLoading(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function markFontsReady() {
  if (state.fontsReady) return;
  state = {...state, fontsReady: true};
  emit();
}

export function markPosterReady() {
  if (state.posterReady) return;
  state = {...state, posterReady: true};
  emit();
}

export function reportSceneProgress(percent: number) {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  if (clamped <= state.scenePercent) return;
  state = {...state, scenePercent: clamped};
  emit();
}

export function computeCombinedProgress(s: LoadingSnapshot): number {
  const fontsWeight = s.fontsReady ? 35 : 0;
  const posterWeight = s.posterReady ? 35 : 0;
  const sceneWeight = (s.scenePercent / 100) * 30;
  return Math.round(fontsWeight + posterWeight + sceneWeight);
}
