/**
 * Single source of truth for all timing, easing and physics constants across
 * GSAP timelines, `motion` UI components, R3F damping and CSS transitions.
 *
 * Calm, architectural pacing ("the light left on"): slow expo and power3 curves,
 * no bounce or elastic easing anywhere.
 */
export const MOTION_EASE = {
  /** Primary architectural deceleration (`expo.out` in GSAP). */
  cssExpoOut: 'cubic-bezier(0.16, 1, 0.3, 1)',
  tupleExpoOut: [0.16, 1, 0.3, 1] as const,
  gsapExpoOut: 'expo.out',

  /** Smooth structural arrival (`power3.out` in GSAP). */
  cssPower3Out: 'cubic-bezier(0.22, 1, 0.36, 1)',
  tuplePower3Out: [0.22, 1, 0.36, 1] as const,
  gsapPower3Out: 'power3.out',
  gsapPower3InOut: 'power3.inOut',

  /** Typography split reveal (`power4.out` in GSAP). */
  gsapPower4Out: 'power4.out',
  tuplePower4Out: [0.16, 1, 0.3, 1] as const,
} as const;

export const MOTION_DURATION = {
  fast: 0.25,
  langFade: 0.28,
  base: 0.4,
  transitionEnter: 0.36,
  transitionExit: 0.38,
  transitionWatchdogMs: 4000,
  lcpDecodeTimeoutMs: 700,
  slow: 0.8,
  reveal: 0.72,
  splitStagger: 0.045,
  introMinMs: 900,
  introCapMs: 2200,
  introExitMs: 750,
  introWatchdogMs: 2200 + 750 + 300,
  introSkipDelayMs: 400,
  cursorFollow: 0.18,
  magneticFollow: 0.25,
  magneticMaxPx: 3,
  lanternFadeSec: 1.5,
} as const;

/** Damping times (smoothTime in seconds) passed into `maath/easing` inside R3F `useFrame`. */
export const SCENE_DAMPING = {
  camera: 0.45,
  lantern: 0.16,
  beam: 0.25,
  floor: 0.35,
} as const;
