'use client';

import dynamic from 'next/dynamic';
import {useEffect, useRef} from 'react';

import {markPosterReady} from '@/motion/loading-bus';
import {useMotion} from '@/motion/MotionProvider';
import {ScrollTrigger, useGSAP} from '@/motion/gsap-setup';
import {SceneFrame} from '@/three/SceneFrame';

const HeroStreetCanvas = dynamic(() => import('@/three/scenes/HeroStreetCanvas'), {
  ssr: false,
});

type HeroSceneProps = {
  alt: string;
  sectionRef?: React.RefObject<HTMLElement | null>;
};

/**
 * Right-bleeding Hero 3D street showcase with an immediate static SSR poster
 * (protected LCP element) fading into the lazy R3F street scene post-LCP.
 */
export function HeroScene({alt, sectionRef}: HeroSceneProps) {
  const {reducedMotion, stepDownQuality, introCompletedVersion} = useMotion();
  const scrollProgressRef = useRef(0);
  const localWrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    markPosterReady();
  }, []);

  useGSAP(
    () => {
      if (reducedMotion) return;
      const triggerEl =
        sectionRef?.current ?? localWrapRef.current?.closest('section') ?? localWrapRef.current;
      if (!triggerEl) return;

      const st = ScrollTrigger.create({
        trigger: triggerEl,
        start: 'top top',
        end: 'bottom top',
        scrub: 0.6,
        onUpdate: (self) => {
          scrollProgressRef.current = self.progress;
        },
      });

      return () => {
        st.kill();
      };
    },
    {dependencies: [reducedMotion]},
  );

  const poster = (
    <picture className="block h-full w-full">
      <source
        media="(max-width: 1023px)"
        srcSet="/images/scenes/hero-poster-mobile.avif"
        type="image/avif"
      />
      <source
        media="(max-width: 1023px)"
        srcSet="/images/scenes/hero-poster-mobile.webp"
        type="image/webp"
      />
      <source srcSet="/images/scenes/hero-poster-desktop.avif" type="image/avif" />
      <img
        src="/images/scenes/hero-poster-desktop.webp"
        alt={alt}
        width={1440}
        height={900}
        fetchPriority="high"
        decoding="async"
        onLoad={() => markPosterReady()}
        onError={() => markPosterReady()}
        className="h-full w-full object-cover"
      />
    </picture>
  );

  return (
    <div ref={localWrapRef} className="h-full w-full">
      <SceneFrame
        id="hero-street"
        minimumTier="med"
        poster={poster}
        className="relative h-full w-full overflow-hidden rounded-sm border border-stone bg-ink lg:rounded-r-none"
      >
        {({
          tier,
          frameloop,
          captureMode,
          contextLost,
          onContextLost,
          onContextRestored,
          onReady,
        }) => (
          <HeroStreetCanvas
            tier={tier}
            frameloop={frameloop}
            captureMode={captureMode}
            contextLost={contextLost}
            scrollProgressRef={scrollProgressRef}
            introTrigger={introCompletedVersion}
            onStepDown={stepDownQuality}
            onContextLost={onContextLost}
            onContextRestored={onContextRestored}
            onReady={onReady}
          />
        )}
      </SceneFrame>
    </div>
  );
}
