'use client';

import {useRef} from 'react';

import {gsap, useGSAP} from '@/motion/gsap-setup';
import {useMotion} from '@/motion/MotionProvider';
import {MOTION_DURATION, MOTION_EASE} from '@/motion/tokens';

/**
 * Quiet dusk gable silhouette with a single amber window glowing behind it,
 * animated with GSAP strictly on transform and opacity when motion is allowed.
 */
export function ThankYouWindow() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const glowRef = useRef<SVGRectElement>(null);
  const paneRef = useRef<SVGRectElement>(null);
  const {reducedMotion} = useMotion();

  useGSAP(
    () => {
      if (reducedMotion || !paneRef.current || !glowRef.current) return;

      const tl = gsap.timeline();
      tl.fromTo(
        paneRef.current,
        {opacity: 0.25, scale: 0.92, transformOrigin: 'center center'},
        {
          opacity: 1,
          scale: 1,
          duration: MOTION_DURATION.slow,
          ease: MOTION_EASE.gsapExpoOut,
        },
      );
      tl.fromTo(
        glowRef.current,
        {opacity: 0},
        {
          opacity: 0.45,
          duration: MOTION_DURATION.reveal,
          ease: MOTION_EASE.gsapPower3Out,
        },
        '-=0.45',
      );
    },
    {scope: wrapRef, dependencies: [reducedMotion]},
  );

  return (
    <div
      ref={wrapRef}
      aria-hidden="true"
      className="flex items-center justify-center rounded-sm border border-stone bg-ink p-8"
    >
      <svg viewBox="0 0 180 210" className="h-44 w-auto" fill="none">
        <defs>
          <radialGradient id="hb-thankyou-halo" cx="50%" cy="52%" r="50%">
            <stop offset="0%" stopColor="#E9A23B" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#10303A" stopOpacity="0" />
          </radialGradient>
        </defs>
        <path
          d="M28 190V78L90 26L152 78V190H28Z"
          fill="#163945"
          stroke="#CFC8B8"
          strokeOpacity="0.35"
          strokeWidth="1.5"
        />
        <rect ref={glowRef} x="24" y="64" width="132" height="106" fill="url(#hb-thankyou-halo)" />
        <rect x="70" y="92" width="40" height="58" rx="1" fill="#0B222A" />
        <rect ref={paneRef} x="73" y="95" width="34" height="52" rx="1" fill="#E9A23B" />
        <line x1="90" y1="95" x2="90" y2="147" stroke="#10303A" strokeWidth="2" />
        <line x1="73" y1="115" x2="107" y2="115" stroke="#10303A" strokeWidth="2" />
      </svg>
    </div>
  );
}
