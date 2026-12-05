'use client';

import {Canvas, useFrame, useThree} from '@react-three/fiber';
import {damp} from 'maath/easing';
import {useEffect, useMemo, useRef} from 'react';
import * as THREE from 'three';

import {SCENE_DAMPING} from '@/motion/tokens';
import {QualityController} from '@/three/QualityController';
import {SafeBloomComposer} from '@/three/SafeBloomComposer';
import {getTierDprMax, readQualityOverride, type QualityTier} from '@/three/detect';
import {BEACON_BEAM_SHADER, DUST_PARTICLE_SHADER} from '@/three/shaders';

const SKYLINE_BACK = [
  {x: -10.5, w: 2.3, h: 2.6, z: -7.4},
  {x: -7.8, w: 2.4, h: 3.1, z: -7.6},
  {x: -4.9, w: 2.2, h: 2.4, z: -7.3},
  {x: -2.2, w: 2.4, h: 3.3, z: -7.5},
  {x: 0.7, w: 2.3, h: 2.9, z: -7.4},
  {x: 3.5, w: 2.5, h: 3.7, z: -7.5},
  {x: 6.4, w: 2.2, h: 3.2, z: -7.3},
  {x: 9.1, w: 2.4, h: 2.7, z: -7.4},
] as const;

const SKYLINE_FRONT = [
  {x: -11.4, w: 2.0, h: 2.0, z: -6.1},
  {x: -8.9, w: 2.1, h: 2.4, z: -6.2},
  {x: -6.4, w: 2.0, h: 1.9, z: -6.0},
  {x: -3.8, w: 2.2, h: 2.5, z: -6.1},
  {x: -1.1, w: 2.0, h: 2.2, z: -6.2},
  {x: 1.5, w: 2.1, h: 2.9, z: -6.0},
  {x: 4.1, w: 2.2, h: 3.4, z: -5.9},
  {x: 6.8, w: 2.0, h: 2.7, z: -6.1},
  {x: 9.4, w: 2.1, h: 2.2, z: -6.0},
  {x: 11.8, w: 2.0, h: 2.0, z: -6.1},
] as const;

const DISTANT_WINDOWS = [
  {x: 1.3, y: 0.85, z: -4.95},
  {x: 4.4, y: 1.15, z: -4.85},
  {x: 6.6, y: 0.72, z: -5.05},
  {x: 7.1, y: 1.05, z: -5.05},
  {x: 9.2, y: 0.55, z: -4.95},
] as const;

function BeaconWorld({variant, captureMode}: {variant: 'full' | 'compact'; captureMode: boolean}) {
  const {pointer, gl} = useThree();
  const beamGroupRef = useRef<THREE.Group>(null);
  const beamMatRef = useRef<THREE.ShaderMaterial>(null);
  const dustMatRef = useRef<THREE.ShaderMaterial>(null);
  const particleCount = variant === 'full' ? 620 : 340;

  const beamUniforms = useMemo(
    () => ({
      uColor: {value: new THREE.Color('#e9a23b')},
      uOpacity: {value: 0.28},
      uTime: {value: 0},
    }),
    [],
  );

  const dustUniforms = useMemo(
    () => ({
      uColor: {value: new THREE.Color('#ebd5af')},
      uTime: {value: 0},
      uPixelRatio: {value: Math.min(gl.getPixelRatio(), 2)},
      uOpacity: {value: 0.18},
    }),
    [gl],
  );

  const dustGeometry = useMemo(() => {
    const geom = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);
    const scales = new Float32Array(particleCount);
    const phases = new Float32Array(particleCount);

    for (let i = 0; i < particleCount; i += 1) {
      const seedA = Math.sin(i * 12.9898) * 43758.5453;
      const seedB = Math.sin(i * 78.233) * 43758.5453;
      const seedC = Math.sin(i * 39.425) * 43758.5453;
      const rA = seedA - Math.floor(seedA);
      const rB = seedB - Math.floor(seedB);
      const rC = seedC - Math.floor(seedC);

      positions[i * 3] = (rA - 0.5) * 22;
      positions[i * 3 + 1] = rB * 7 - 1.5;
      positions[i * 3 + 2] = -2.2 - rC * 4.5;
      scales[i] = 0.65 + (i % 5) * 0.18;
      phases[i] = rC * Math.PI * 2;
    }

    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geom.setAttribute('aScale', new THREE.BufferAttribute(scales, 1));
    geom.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    return geom;
  }, [particleCount]);

  const unitBox = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  const unitPlane = useMemo(() => new THREE.PlaneGeometry(1, 1), []);

  useEffect(() => {
    return () => {
      dustGeometry.dispose();
      unitBox.dispose();
      unitPlane.dispose();
    };
  }, [dustGeometry, unitBox, unitPlane]);

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const t = captureMode ? 1.8 : state.clock.elapsedTime;

    if (beamMatRef.current) {
      beamMatRef.current.uniforms.uTime.value = t;
      beamMatRef.current.uniforms.uOpacity.value = variant === 'full' ? 0.3 : 0.22;
    }
    if (dustMatRef.current) {
      dustMatRef.current.uniforms.uTime.value = t;
      dustMatRef.current.uniforms.uOpacity.value = variant === 'full' ? 0.18 : 0.14;
    }

    if (beamGroupRef.current) {
      const idleRoll = Math.sin(t * 0.25) * 0.05;
      const targetRoll = captureMode ? 0.0 : idleRoll + pointer.y * 0.06 - pointer.x * 0.05;
      const holder = {r: beamGroupRef.current.rotation.z};
      damp(holder, 'r', targetRoll, SCENE_DAMPING.beam, delta);
      beamGroupRef.current.rotation.z = holder.r;
    }
  });

  return (
    <>
      <ambientLight intensity={0.28} />

      <group position={[0, -2.05, 0]}>
        {/* Mid-ground twilight skyline silhouette */}
        {SKYLINE_BACK.map((b, idx) => (
          <mesh
            key={`back-${idx}`}
            geometry={unitBox}
            position={[b.x, b.h * 0.5, b.z]}
            scale={[b.w, b.h, 1.4]}
          >
            <meshBasicMaterial color="#0e2933" />
          </mesh>
        ))}

        {/* Deeper foreground Dutch brick facades with stepped roof caps */}
        {SKYLINE_FRONT.map((b, idx) => (
          <group key={`front-${idx}`} position={[b.x, 0, b.z]}>
            <mesh geometry={unitBox} position={[0, b.h * 0.5, 0]} scale={[b.w, b.h, 1.4]}>
              <meshBasicMaterial color="#091e26" />
            </mesh>
            <mesh geometry={unitBox} position={[0, b.h + 0.08, 0]} scale={[b.w * 0.72, 0.16, 1.1]}>
              <meshBasicMaterial color="#0b222b" />
            </mesh>
          </group>
        ))}

        {/* Quiet pinpoint evening windows across right skyline */}
        {DISTANT_WINDOWS.map((w, idx) => (
          <mesh
            key={`dw-${idx}`}
            geometry={unitPlane}
            position={[w.x, w.y, w.z]}
            scale={[0.16, 0.24, 1]}
          >
            <meshBasicMaterial color="#c98936" transparent opacity={0.68} />
          </mesh>
        ))}

        {/* Baken warm lit window on right-hand roof tower */}
        <mesh geometry={unitPlane} position={[4.1, 2.75, -5.18]} scale={[0.3, 0.46, 1]}>
          <meshBasicMaterial color="#e9a23b" />
        </mesh>

        {/* Smooth feathered Rayleigh atmospheric wash replacing hard cone mesh */}
        <group ref={beamGroupRef} position={[0, 1.25, -4.6]}>
          <mesh geometry={unitPlane} position={[0.4, 1.15, 0]} scale={[18, 8.5, 1]}>
            <shaderMaterial
              ref={beamMatRef}
              transparent
              depthWrite={false}
              blending={THREE.AdditiveBlending}
              uniforms={beamUniforms}
              vertexShader={BEACON_BEAM_SHADER.vertexShader}
              fragmentShader={BEACON_BEAM_SHADER.fragmentShader}
            />
          </mesh>
        </group>
      </group>

      <points geometry={dustGeometry}>
        <shaderMaterial
          ref={dustMatRef}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          uniforms={dustUniforms}
          vertexShader={DUST_PARTICLE_SHADER.vertexShader}
          fragmentShader={DUST_PARTICLE_SHADER.fragmentShader}
        />
      </points>
    </>
  );
}

type BeaconSkylineCanvasProps = {
  variant: 'full' | 'compact';
  tier: QualityTier;
  frameloop: 'always' | 'demand' | 'never';
  captureMode: boolean;
  contextLost: boolean;
  onStepDown: () => void;
  onContextLost: () => void;
  onContextRestored: () => void;
  onReady: () => void;
};

export default function BeaconSkylineCanvas({
  variant,
  tier,
  frameloop,
  captureMode,
  contextLost,
  onStepDown,
  onContextLost,
  onContextRestored,
  onReady,
}: BeaconSkylineCanvasProps) {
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
      camera={{position: [0, 0.3, 6.8], fov: 46, near: 0.2, far: 45}}
      gl={{antialias: false, powerPreference: 'high-performance', alpha: true}}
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
        setTimeout(() => {
          requestAnimationFrame(() => requestAnimationFrame(onReady));
        }, 0);
      }}
    >
      <QualityController
        sceneId={`beacon-${variant}`}
        forcedUrlOverride={Boolean(readQualityOverride())}
        onStepDown={onStepDown}
      />
      <BeaconWorld variant={variant} captureMode={captureMode} />
      <SafeBloomComposer enabled={!contextLost} luminanceThreshold={0.86} intensity={0.45} />
    </Canvas>
  );
}
