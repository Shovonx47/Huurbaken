'use client';

import dynamic from 'next/dynamic';

import {useMotion} from '@/motion/MotionProvider';
import {SceneFrame} from '@/three/SceneFrame';

const BeaconSkylineCanvas = dynamic(() => import('@/three/scenes/BeaconSkylineCanvas'), {
  ssr: false,
});

type BeaconSceneProps = {
  variant?: 'full' | 'compact';
};

/**
 * Closing CTA night skyline and sweeping amber beacon. Uses high-tier WebGL2
 * with bloom and 1,500 drifting dust points; renders a crisp CSS gradient
 * skyline poster automatically on `med`, `low`, and reduced-motion setups.
 */
export function BeaconScene({variant = 'full'}: BeaconSceneProps) {
  const {stepDownQuality} = useMotion();

  const cssPoster = (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden bg-ink"
      style={{
        backgroundImage:
          variant === 'full'
            ? 'radial-gradient(ellipse 68% 72% at 78% 42%, rgba(233, 162, 59, 0.24) 0%, rgba(28, 68, 82, 0.32) 45%, rgba(16, 48, 58, 0.96) 100%)'
            : 'radial-gradient(ellipse 55% 65% at 82% 48%, rgba(233, 162, 59, 0.16) 0%, rgba(16, 48, 58, 0.98) 72%)',
      }}
    >
      <div className="absolute right-[18%] bottom-6 h-5 w-3 rounded-[1px] bg-amber/75 shadow-[0_0_24px_rgba(233,162,59,0.5)]" />
    </div>
  );

  return (
    <SceneFrame
      id={`beacon-${variant}`}
      minimumTier="high"
      poster={cssPoster}
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      {({tier, frameloop, captureMode, contextLost, onContextLost, onContextRestored, onReady}) => (
        <BeaconSkylineCanvas
          variant={variant}
          tier={tier}
          frameloop={frameloop}
          captureMode={captureMode}
          contextLost={contextLost}
          onStepDown={stepDownQuality}
          onContextLost={onContextLost}
          onContextRestored={onContextRestored}
          onReady={onReady}
        />
      )}
    </SceneFrame>
  );
}
