'use client';

import dynamic from 'next/dynamic';

import {useMotion} from '@/motion/MotionProvider';
import {SceneFrame} from '@/three/SceneFrame';

const ProcessAltbauCanvas = dynamic(() => import('@/three/scenes/ProcessAltbauCanvas'), {
  ssr: false,
});

type ProcessSceneProps = {
  stepsCount: number;
  activeStep: number;
  alt: string;
  className?: string;
};

/**
 * Architectural Altbau cutaway shared across Home (`stepsCount={3}`) and
 * `/how-it-works` (`stepsCount={5}`), easing toward the active floor as DOM steps change.
 */
export function ProcessScene({stepsCount, activeStep, alt, className}: ProcessSceneProps) {
  const {stepDownQuality} = useMotion();

  const poster = (
    <picture className="block h-full w-full">
      <source srcSet="/images/scenes/process-poster-desktop.avif" type="image/avif" />
      <img
        src="/images/scenes/process-poster-desktop.webp"
        alt={alt}
        width={1200}
        height={900}
        decoding="async"
        className="h-full w-full object-cover"
      />
    </picture>
  );

  return (
    <SceneFrame
      id={`process-altbau-${stepsCount}`}
      minimumTier="med"
      poster={poster}
      className={
        className ??
        'relative aspect-[4/3] w-full overflow-hidden rounded-sm border border-stone bg-ink'
      }
    >
      {({tier, frameloop, captureMode, onContextLost, onContextRestored, onReady}) => (
        <ProcessAltbauCanvas
          stepsCount={stepsCount}
          activeStep={activeStep}
          tier={tier}
          frameloop={frameloop}
          captureMode={captureMode}
          onStepDown={stepDownQuality}
          onContextLost={onContextLost}
          onContextRestored={onContextRestored}
          onReady={onReady}
        />
      )}
    </SceneFrame>
  );
}
