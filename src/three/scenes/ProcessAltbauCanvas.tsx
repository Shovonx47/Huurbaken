'use client';

import {Canvas, useFrame, useThree} from '@react-three/fiber';
import {damp, damp2} from 'maath/easing';
import {useEffect, useMemo, useRef} from 'react';
import * as THREE from 'three';

import {SCENE_DAMPING} from '@/motion/tokens';
import {QualityController} from '@/three/QualityController';
import {getTierDprMax, readQualityOverride, type QualityTier} from '@/three/detect';
import {LIVE_PHOTO_SHADER} from '@/three/shaders';

const STEP_PHOTO_URLS = [
  '/images/dusk-apartment-windows.jpg',
  '/images/brick-facade-amber-blinds.jpg',
  '/images/dusk-lit-brick-window.jpg',
  '/images/sandstone-altbau-windows.jpg',
  '/images/ochre-residential-windows.jpg',
] as const;

type LoadedEntry = {
  texture: THREE.Texture;
  aspect: number;
};

function createFallbackTexture() {
  const data = new Uint8Array([16, 48, 58, 255]);
  const tex = new THREE.DataTexture(data, 1, 1, THREE.RGBAFormat);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function LivePhotoStage({
  stepsCount,
  activeStep,
  captureMode,
  onReady,
}: {
  stepsCount: number;
  activeStep: number;
  captureMode: boolean;
  onReady: () => void;
}) {
  const {size, pointer, viewport, invalidate} = useThree();
  const matRef = useRef<THREE.ShaderMaterial>(null);
  const fallbackTex = useMemo(() => createFallbackTexture(), []);
  const entriesRef = useRef<Record<number, LoadedEntry>>({});

  const targetStep = Math.max(0, Math.min(stepsCount - 1, activeStep)) % STEP_PHOTO_URLS.length;
  const activeUrlIndexRef = useRef(targetStep);
  const prevUrlIndexRef = useRef(targetStep);
  const blendRef = useRef(1);
  const panRef = useRef(new THREE.Vector2(0, 0));
  const readyFiredRef = useRef(false);

  const uniforms = useMemo(
    () => ({
      uTexPrev: {value: fallbackTex as THREE.Texture},
      uTexCurr: {value: fallbackTex as THREE.Texture},
      uBlend: {value: 1},
      uTime: {value: 0},
      uPan: {value: new THREE.Vector2(0, 0)},
      uPrevAspect: {value: 4 / 3},
      uCurrAspect: {value: 4 / 3},
      uContainerAspect: {value: 4 / 3},
    }),
    [fallbackTex],
  );

  // Preload curated architectural photographs asynchronously cleanly into sRGB textures.
  useEffect(() => {
    let disposed = false;
    const loader = new THREE.TextureLoader();

    const loadIndex = (index: number) => {
      const url = STEP_PHOTO_URLS[index];
      if (!url || entriesRef.current[index]) return;

      loader.load(url, (tex) => {
        if (disposed) {
          tex.dispose();
          return;
        }
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.minFilter = THREE.LinearFilter;
        tex.magFilter = THREE.LinearFilter;
        tex.generateMipmaps = false;

        const img = tex.image as {width?: number; height?: number} | undefined;
        const aspect = img?.width && img?.height ? img.width / img.height : 4 / 3;
        entriesRef.current[index] = {texture: tex, aspect};

        if (matRef.current && activeUrlIndexRef.current === index) {
          matRef.current.uniforms.uTexCurr.value = tex;
          matRef.current.uniforms.uCurrAspect.value = aspect;
          if (prevUrlIndexRef.current === index) {
            matRef.current.uniforms.uTexPrev.value = tex;
            matRef.current.uniforms.uPrevAspect.value = aspect;
          }
          invalidate();
        }

        if (index === 0 && !readyFiredRef.current) {
          readyFiredRef.current = true;
          invalidate();
          requestAnimationFrame(onReady);
        }
      });
    };

    const count = Math.min(stepsCount, STEP_PHOTO_URLS.length);
    loadIndex(0);
    for (let i = 1; i < count; i += 1) {
      loadIndex(i);
    }

    const entries = entriesRef.current;
    return () => {
      disposed = true;
      Object.values(entries).forEach((entry) => entry.texture.dispose());
      fallbackTex.dispose();
    };
  }, [stepsCount, fallbackTex, invalidate, onReady]);

  // Trigger smooth cross-dissolve whenever the active process step changes.
  useEffect(() => {
    const nextIdx = targetStep;
    if (nextIdx === activeUrlIndexRef.current) return;

    const prevEntry = entriesRef.current[activeUrlIndexRef.current];
    const nextEntry = entriesRef.current[nextIdx];

    if (prevEntry && matRef.current) {
      matRef.current.uniforms.uTexPrev.value = prevEntry.texture;
      matRef.current.uniforms.uPrevAspect.value = prevEntry.aspect;
      prevUrlIndexRef.current = activeUrlIndexRef.current;
    }

    if (nextEntry && matRef.current) {
      matRef.current.uniforms.uTexCurr.value = nextEntry.texture;
      matRef.current.uniforms.uCurrAspect.value = nextEntry.aspect;
      blendRef.current = 0;
      matRef.current.uniforms.uBlend.value = 0;
    }

    activeUrlIndexRef.current = nextIdx;
    invalidate();
  }, [targetStep, invalidate]);

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const mat = matRef.current;
    if (!mat) return;

    const t = captureMode ? 1.4 : state.clock.elapsedTime;
    mat.uniforms.uTime.value = t;
    mat.uniforms.uContainerAspect.value = size.width / Math.max(1, size.height);

    if (blendRef.current < 0.999) {
      if (captureMode) {
        blendRef.current = 1;
      } else {
        const holder = {v: blendRef.current};
        damp(holder, 'v', 1, SCENE_DAMPING.floor, delta);
        blendRef.current = holder.v;
      }
      mat.uniforms.uBlend.value = blendRef.current;
    }

    if (captureMode) {
      panRef.current.set(0, 0);
    } else {
      damp2(panRef.current, [pointer.x, pointer.y], SCENE_DAMPING.camera, delta);
    }
    (mat.uniforms.uPan.value as THREE.Vector2).copy(panRef.current);
  });

  return (
    <mesh>
      <planeGeometry args={[viewport.width, viewport.height]} />
      <shaderMaterial
        ref={matRef}
        uniforms={uniforms}
        vertexShader={LIVE_PHOTO_SHADER.vertexShader}
        fragmentShader={LIVE_PHOTO_SHADER.fragmentShader}
      />
    </mesh>
  );
}

type ProcessAltbauCanvasProps = {
  stepsCount: number;
  activeStep: number;
  tier: QualityTier;
  frameloop: 'always' | 'demand' | 'never';
  captureMode: boolean;
  onStepDown: () => void;
  onContextLost: () => void;
  onContextRestored: () => void;
  onReady: () => void;
};

export default function ProcessAltbauCanvas({
  stepsCount,
  activeStep,
  tier,
  frameloop,
  captureMode,
  onStepDown,
  onContextLost,
  onContextRestored,
  onReady,
}: ProcessAltbauCanvasProps) {
  const listenersRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      listenersRef.current?.();
    };
  }, []);

  return (
    <Canvas
      dpr={[1, getTierDprMax(tier)]}
      frameloop={frameloop}
      orthographic
      camera={{position: [0, 0, 5], zoom: 100, near: 0.1, far: 20}}
      gl={{antialias: true, powerPreference: 'default', alpha: false}}
      onCreated={({gl}) => {
        const canvas = gl.domElement;
        const lost = (e: Event) => {
          e.preventDefault();
          onContextLost();
        };
        const restored = () => onContextRestored();
        canvas.addEventListener('webglcontextlost', lost);
        canvas.addEventListener('webglcontextrestored', restored);
        listenersRef.current = () => {
          canvas.removeEventListener('webglcontextlost', lost);
          canvas.removeEventListener('webglcontextrestored', restored);
        };
      }}
    >
      <QualityController
        sceneId={`process-altbau-${stepsCount}`}
        forcedUrlOverride={Boolean(readQualityOverride())}
        onStepDown={onStepDown}
      />
      <LivePhotoStage
        stepsCount={stepsCount}
        activeStep={activeStep}
        captureMode={captureMode}
        onReady={onReady}
      />
    </Canvas>
  );
}
