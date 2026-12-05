export const REDUCE_MOTION_STORAGE_KEY = 'huurbaken-reduce-motion';
export const INTRO_SEEN_STORAGE_KEY = 'huurbaken-intro-seen';

/**
 * Tiny inline script executed before first paint in `<head>` so user preference
 * (`localStorage`) + OS preference apply cleanly with zero hydration/visual flash.
 */
export const REDUCED_MOTION_BOOT_SCRIPT = `
(() => {
  try {
    var root = document.documentElement;
    var stored = localStorage.getItem('${REDUCE_MOTION_STORAGE_KEY}');
    var osReduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var reduced = stored === 'true' ? true : stored === 'false' ? false : !!osReduce;
    root.dataset.reducedMotion = reduced ? 'true' : 'false';
    var params = new URLSearchParams(window.location.search);
    var forceIntro = params.get('intro') === '1';
    var saveData = navigator.connection && navigator.connection.saveData;
    var isHome = /^\\/(nl|en|de|fr|it|es)\\/?$/.test(window.location.pathname) || window.location.pathname === '/';
    var seen = sessionStorage.getItem('${INTRO_SEEN_STORAGE_KEY}') === '1';
    var showIntro = !reduced && !saveData && (forceIntro || (isHome && !seen));
    root.dataset.motion = showIntro ? 'intro' : 'idle';
  } catch (e) {
    document.documentElement.dataset.reducedMotion = 'false';
    document.documentElement.dataset.motion = 'idle';
  }
})();
`.trim();

export function readStoredReducedMotion(): boolean | null {
  if (typeof window === 'undefined') {
    return null;
  }

  try {
    const raw = window.localStorage.getItem(REDUCE_MOTION_STORAGE_KEY);
    if (raw === 'true') return true;
    if (raw === 'false') return false;
  } catch {
    return null;
  }

  return null;
}

export function writeStoredReducedMotion(value: boolean) {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    window.localStorage.setItem(REDUCE_MOTION_STORAGE_KEY, value ? 'true' : 'false');
    document.documentElement.dataset.reducedMotion = value ? 'true' : 'false';
  } catch {
    document.documentElement.dataset.reducedMotion = value ? 'true' : 'false';
  }
}
