'use client';

import {useThree} from '@react-three/fiber';
import {Bloom, EffectComposer} from '@react-three/postprocessing';
import {Component, type ReactNode} from 'react';

type ComposerBoundaryState = {hasError: boolean};

class ComposerErrorBoundary extends Component<{children: ReactNode}, ComposerBoundaryState> {
  state: ComposerBoundaryState = {hasError: false};

  static getDerivedStateFromError(): ComposerBoundaryState {
    return {hasError: true};
  }

  componentDidCatch() {
    // Postprocessing can fail transiently if a WebGL context is lost mid-frame;
    // swallowing here preserves the parent Canvas so webglcontextrestored can recover.
  }

  render() {
    if (this.state.hasError) {
      return null;
    }
    return this.props.children;
  }
}

type SafeBloomComposerProps = {
  enabled: boolean;
  luminanceThreshold: number;
  intensity: number;
};

/**
 * Guards `<EffectComposer>` against WebGL context loss where `getContextAttributes()`
 * becomes null and `postprocessing`'s `setRenderer`/`addPass` would otherwise throw.
 */
export function SafeBloomComposer({
  enabled,
  luminanceThreshold,
  intensity,
}: SafeBloomComposerProps) {
  const gl = useThree((state) => state.gl);
  const rawContext = gl.getContext();
  const contextHealthy =
    enabled && !rawContext.isContextLost() && rawContext.getContextAttributes() !== null;

  if (!contextHealthy) {
    return null;
  }

  return (
    <ComposerErrorBoundary>
      <EffectComposer multisampling={0}>
        <Bloom mipmapBlur luminanceThreshold={luminanceThreshold} intensity={intensity} />
      </EffectComposer>
    </ComposerErrorBoundary>
  );
}
