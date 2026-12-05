'use client';

import {ContactShadows} from '@react-three/drei';
import {Canvas, useFrame, useThree} from '@react-three/fiber';
import {damp, damp3} from 'maath/easing';
import {useEffect, useMemo, useRef} from 'react';
import * as THREE from 'three';

import {SCENE_DAMPING} from '@/motion/tokens';
import {QualityController} from '@/three/QualityController';
import {SafeBloomComposer} from '@/three/SafeBloomComposer';
import {getTierDprMax, readQualityOverride, type QualityTier} from '@/three/detect';
import {
  SKY_BACKDROP_FRAGMENT,
  SKY_BACKDROP_UNIFORMS,
  SKY_BACKDROP_VERTEX,
  WINDOW_SHADER,
  createPlasterRoughnessTexture,
} from '@/three/shaders';

type BuildingSpec = {
  x: number;
  z: number;
  width: number;
  height: number;
  depth: number;
  roofStyle: 'gabled' | 'mansard';
  roofHeight: number;
  color: string;
  plinthColor: string;
  corniceColor: string;
  floors: number;
  cols: number;
  isCenterBaken?: boolean;
};

const BUILDINGS: readonly BuildingSpec[] = [
  {
    x: -10.6,
    z: -2.4,
    width: 2.3,
    height: 5.5,
    depth: 2.3,
    roofStyle: 'mansard',
    roofHeight: 1.0,
    color: '#c9bfae',
    plinthColor: '#3a4245',
    corniceColor: '#ded6c6',
    floors: 4,
    cols: 3,
  },
  {
    x: -8.1,
    z: -3.2,
    width: 2.35,
    height: 6.2,
    depth: 2.4,
    roofStyle: 'gabled',
    roofHeight: 1.35,
    color: '#914635',
    plinthColor: '#333b3e',
    corniceColor: '#cfc8b8',
    floors: 5,
    cols: 3,
  },
  {
    x: -5.6,
    z: -3.9,
    width: 2.45,
    height: 5.9,
    depth: 2.5,
    roofStyle: 'mansard',
    roofHeight: 1.05,
    color: '#ddd5c5',
    plinthColor: '#3e474b',
    corniceColor: '#cfc8b8',
    floors: 4,
    cols: 3,
  },
  {
    x: -3.0,
    z: -4.5,
    width: 2.4,
    height: 6.65,
    depth: 2.6,
    roofStyle: 'gabled',
    roofHeight: 1.35,
    color: '#c5bcab',
    plinthColor: '#364044',
    corniceColor: '#e2dacb',
    floors: 5,
    cols: 3,
  },
  {
    x: -0.4,
    z: -5.0,
    width: 2.65,
    height: 7.05,
    depth: 2.75,
    roofStyle: 'mansard',
    roofHeight: 1.15,
    color: '#8f3f2d',
    plinthColor: '#2c3539',
    corniceColor: '#dfd7c7',
    floors: 5,
    cols: 4,
    isCenterBaken: true,
  },
  {
    x: 2.4,
    z: -5.3,
    width: 2.45,
    height: 6.3,
    depth: 2.5,
    roofStyle: 'gabled',
    roofHeight: 1.25,
    color: '#203f4a',
    plinthColor: '#162d36',
    corniceColor: '#cfc8b8',
    floors: 5,
    cols: 3,
  },
  {
    x: 5.0,
    z: -4.7,
    width: 2.35,
    height: 5.8,
    depth: 2.4,
    roofStyle: 'mansard',
    roofHeight: 1.0,
    color: '#dcd4c4',
    plinthColor: '#3c4549',
    corniceColor: '#cfc8b8',
    floors: 4,
    cols: 3,
  },
  {
    x: 7.5,
    z: -4.0,
    width: 2.45,
    height: 6.45,
    depth: 2.5,
    roofStyle: 'gabled',
    roofHeight: 1.3,
    color: '#c3baaa',
    plinthColor: '#353e42',
    corniceColor: '#e2dacb',
    floors: 5,
    cols: 3,
  },
  {
    x: 10.1,
    z: -3.3,
    width: 2.35,
    height: 5.95,
    depth: 2.4,
    roofStyle: 'mansard',
    roofHeight: 1.05,
    color: '#914635',
    plinthColor: '#333b3e',
    corniceColor: '#dfd7c7',
    floors: 4,
    cols: 3,
  },
  {
    x: 12.6,
    z: -2.5,
    width: 2.25,
    height: 5.45,
    depth: 2.3,
    roofStyle: 'gabled',
    roofHeight: 1.15,
    color: '#1f3e49',
    plinthColor: '#162c34',
    corniceColor: '#cfc8b8',
    floors: 4,
    cols: 3,
  },
  {
    x: 15.0,
    z: -1.8,
    width: 2.3,
    height: 5.65,
    depth: 2.3,
    roofStyle: 'mansard',
    roofHeight: 1.0,
    color: '#cec6b6',
    plinthColor: '#384145',
    corniceColor: '#e2dacb',
    floors: 4,
    cols: 3,
  },
];

type WindowMeta = {
  position: THREE.Vector3;
  isBaken: boolean;
  isStaticWarm: boolean;
};

function createRoofGeometry(
  width: number,
  height: number,
  depth: number,
  style: 'gabled' | 'mansard',
) {
  const shape = new THREE.Shape();
  const hw = width * 0.515;
  if (style === 'gabled') {
    shape.moveTo(-hw, 0);
    shape.lineTo(0, height);
    shape.lineTo(hw, 0);
    shape.closePath();
  } else {
    shape.moveTo(-hw, 0);
    shape.lineTo(-hw * 0.72, height);
    shape.lineTo(hw * 0.72, height);
    shape.lineTo(hw, 0);
    shape.closePath();
  }
  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: depth * 0.96,
    bevelEnabled: false,
  });
  geom.translate(0, 0, -depth * 0.48);
  return geom;
}

function StreetWorld({
  tier,
  scrollProgressRef,
  introTrigger,
  captureMode,
}: {
  tier: QualityTier;
  scrollProgressRef: React.MutableRefObject<number>;
  introTrigger: number;
  captureMode: boolean;
}) {
  const {camera, pointer, invalidate} = useThree();
  const instancedRef = useRef<THREE.InstancedMesh>(null);
  const litValuesRef = useRef<Float32Array | null>(null);
  const introOffsetRef = useRef(0);
  const lastIntroRef = useRef(introTrigger);
  const lanternPosRef = useRef(new THREE.Vector3(0, 3.8, -5.0));
  const lastPointerActiveRef = useRef(0);
  const rayPlane = useMemo(() => new THREE.Plane(new THREE.Vector3(0, 0, 1), 4.6), []);
  const raycaster = useMemo(() => new THREE.Raycaster(), []);
  const intersectTarget = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => {
    if (introTrigger > lastIntroRef.current) {
      lastIntroRef.current = introTrigger;
      introOffsetRef.current = 1;
    }
  }, [introTrigger]);

  const plasterRoughness = useMemo(() => createPlasterRoughnessTexture(128), []);

  const buildingSlice = useMemo(() => (tier === 'med' ? BUILDINGS.slice(1, 9) : BUILDINGS), [tier]);

  const {roofs, windowMeta, windowCount} = useMemo(() => {
    const roofList = buildingSlice.map((b) => ({
      geom: createRoofGeometry(b.width, b.roofHeight, b.depth, b.roofStyle),
      pos: [b.x, b.height, b.z] as [number, number, number],
      width: b.width,
      height: b.roofHeight,
      depth: b.depth,
    }));

    const metas: WindowMeta[] = [];
    buildingSlice.forEach((b) => {
      const startY = 1.68;
      const floorStep = (b.height - 2.15) / Math.max(1, b.floors);
      const colSpan = b.width * 0.65;
      const colStep = b.cols > 1 ? colSpan / (b.cols - 1) : 0;

      for (let f = 0; f < b.floors; f += 1) {
        for (let c = 0; c < b.cols; c += 1) {
          const wx = b.x - colSpan * 0.5 + c * colStep;
          const wy = startY + f * floorStep;
          const wz = b.z + b.depth * 0.5 + 0.03;
          const isBaken = Boolean(b.isCenterBaken && f === 2 && c === 1);
          const isStaticWarm =
            !isBaken && ((f + c) % 8 === 0 || (f === 1 && c === 0 && !b.isCenterBaken));
          metas.push({
            position: new THREE.Vector3(wx, wy, wz),
            isBaken,
            isStaticWarm,
          });
        }
      }
    });

    return {
      roofs: roofList,
      windowMeta: metas,
      windowCount: metas.length,
    };
  }, [buildingSlice]);

  const windowGeometry = useMemo(() => new THREE.PlaneGeometry(0.36, 0.64), []);
  const unitBox = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  const unitPlane = useMemo(() => new THREE.PlaneGeometry(1, 1), []);
  const lampPostGeom = useMemo(() => new THREE.CylinderGeometry(0.025, 0.04, 2.3, 8), []);
  const lampGlobeGeom = useMemo(() => new THREE.SphereGeometry(0.085, 10, 10), []);
  const windowUniforms = useMemo(
    () => ({
      uDarkGlass: {value: new THREE.Color('#132d37')},
      uAmberGlow: {value: new THREE.Color('#e9a23b')},
    }),
    [],
  );

  useEffect(() => {
    return () => {
      roofs.forEach((r) => r.geom.dispose());
      windowGeometry.dispose();
      unitBox.dispose();
      unitPlane.dispose();
      lampPostGeom.dispose();
      lampGlobeGeom.dispose();
      plasterRoughness.dispose();
    };
  }, [roofs, windowGeometry, unitBox, unitPlane, lampPostGeom, lampGlobeGeom, plasterRoughness]);

  useEffect(() => {
    const mesh = instancedRef.current;
    if (!mesh) return;

    const initialArr = new Float32Array(windowCount);
    windowMeta.forEach((w, idx) => {
      initialArr[idx] = w.isBaken ? 2.1 : w.isStaticWarm ? 0.52 : 0.0;
    });
    litValuesRef.current = initialArr;

    const dummy = new THREE.Object3D();
    windowMeta.forEach((meta, idx) => {
      dummy.position.copy(meta.position);
      dummy.updateMatrix();
      mesh.setMatrixAt(idx, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;

    const attr = new THREE.InstancedBufferAttribute(initialArr, 1);
    attr.setUsage(THREE.DynamicDrawUsage);
    mesh.geometry.setAttribute('aLit', attr);
    invalidate();
  }, [windowMeta, windowCount, invalidate]);

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const t = captureMode ? 2.4 : state.clock.elapsedTime;

    if (Math.abs(pointer.x) > 0.001 || Math.abs(pointer.y) > 0.001) {
      lastPointerActiveRef.current = t;
    }

    const pointerIdle = captureMode || t - lastPointerActiveRef.current > 3.0;
    if (pointerIdle) {
      lanternPosRef.current.set(Math.sin(t * 0.36) * 7.5, 3.6 + Math.cos(t * 0.28) * 1.0, -4.6);
    } else {
      raycaster.setFromCamera(pointer, camera);
      if (raycaster.ray.intersectPlane(rayPlane, intersectTarget)) {
        damp3(lanternPosRef.current, intersectTarget, SCENE_DAMPING.lantern, delta);
      }
    }

    const mesh = instancedRef.current;
    const arr = litValuesRef.current;
    const aLit = mesh?.geometry.getAttribute('aLit') as THREE.InstancedBufferAttribute | undefined;
    if (aLit && arr) {
      const lx = lanternPosRef.current.x;
      const ly = lanternPosRef.current.y;
      const decayRate = delta / 1.5;

      for (let i = 0; i < windowCount; i += 1) {
        const meta = windowMeta[i];
        if (meta.isBaken) {
          arr[i] = 2.1;
          continue;
        }
        const dx = meta.position.x - lx;
        const dy = meta.position.y - ly;
        const dist = Math.hypot(dx, dy);
        const target = dist < 2.2 ? (1 - dist / 2.2) * 1.55 : meta.isStaticWarm ? 0.52 : 0.0;

        if (target > arr[i]) {
          const holder = {v: arr[i]};
          damp(holder, 'v', target, 0.14, delta);
          arr[i] = holder.v;
        } else {
          arr[i] = Math.max(meta.isStaticWarm ? 0.52 : 0.0, arr[i] - decayRate);
        }
      }
      aLit.needsUpdate = true;
    }

    const scrub = captureMode ? 0 : scrollProgressRef.current;
    if (introOffsetRef.current > 0.001) {
      const holder = {v: introOffsetRef.current};
      damp(holder, 'v', 0, 0.8, delta);
      introOffsetRef.current = holder.v;
    }

    const targetCamX = -1.15 + pointer.x * 0.35 + Math.sin(t * 0.16) * 0.14 - scrub * 0.06;
    const targetCamY = 3.65 + pointer.y * 0.2 + scrub * 0.35 - introOffsetRef.current * 0.3;
    const targetCamZ = 9.7 - scrub * 3.4 + introOffsetRef.current * 1.4;

    damp3(camera.position, [targetCamX, targetCamY, targetCamZ], SCENE_DAMPING.camera, delta);
    camera.lookAt(-0.25, 3.55 + scrub * 0.3, -4.6);
  });

  const streetLamps = [-5.8, -0.8, 4.4];

  return (
    <>
      <fogExp2 attach="fog" args={['#122e37', 0.028]} />
      <hemisphereLight args={['#9db7be', '#0f2932', 0.88]} />
      <directionalLight position={[-7, 11, 9]} intensity={1.18} color="#ffdfb0" />
      <pointLight position={[-0.4, 3.85, -3.1]} intensity={1.8} distance={5} color="#e9a23b" />

      {/* Dusk sky gradient plane */}
      <mesh geometry={unitPlane} position={[0, 7.5, -18]} scale={[72, 30, 1]}>
        <shaderMaterial
          uniforms={SKY_BACKDROP_UNIFORMS}
          vertexShader={SKY_BACKDROP_VERTEX}
          fragmentShader={SKY_BACKDROP_FRAGMENT}
        />
      </mesh>

      {/* Roadway & stone sidewalk curb */}
      <mesh
        geometry={unitPlane}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0, -2]}
        scale={[52, 28, 1]}
      >
        <meshStandardMaterial color="#142931" roughness={0.92} metalness={0.05} />
      </mesh>
      <mesh geometry={unitBox} position={[0, 0.06, -3.2]} scale={[38, 0.12, 4.4]}>
        <meshStandardMaterial color="#1f3740" roughness={0.86} />
      </mesh>

      {/* Canal-house and residential facades with stone plinths, belt courses, portals & dormers */}
      {buildingSlice.map((b, idx) => (
        <group key={idx} position={[b.x, 0, b.z]}>
          {/* Rusticated ground plinth */}
          <mesh
            geometry={unitBox}
            position={[0, 0.62, 0.01]}
            scale={[b.width + 0.04, 1.24, b.depth + 0.02]}
          >
            <meshStandardMaterial
              color={b.plinthColor}
              roughnessMap={plasterRoughness}
              roughness={0.88}
            />
          </mesh>

          {/* Upper masonry/plaster shaft */}
          <mesh
            geometry={unitBox}
            position={[0, 1.24 + (b.height - 1.24) * 0.5, 0]}
            scale={[b.width, b.height - 1.24, b.depth]}
          >
            <meshStandardMaterial
              color={b.color}
              roughnessMap={plasterRoughness}
              roughness={0.84}
              metalness={0.03}
            />
          </mesh>

          {/* Horizontal belt course */}
          <mesh
            geometry={unitBox}
            position={[0, 1.28, b.depth * 0.5 + 0.03]}
            scale={[b.width + 0.08, 0.1, 0.09]}
          >
            <meshStandardMaterial color={b.corniceColor} roughness={0.75} />
          </mesh>

          {/* Overhanging bracketed roof cornice */}
          <mesh
            geometry={unitBox}
            position={[0, b.height - 0.12, b.depth * 0.5 + 0.05]}
            scale={[b.width + 0.12, 0.18, 0.14]}
          >
            <meshStandardMaterial color={b.corniceColor} roughness={0.72} />
          </mesh>

          {/* Timber portal door + warm transom fanlight */}
          <mesh
            geometry={unitBox}
            position={[0, 0.55, b.depth * 0.5 + 0.03]}
            scale={[0.56, 1.1, 0.08]}
          >
            <meshStandardMaterial color="#102932" roughness={0.62} />
          </mesh>
          <mesh
            geometry={unitPlane}
            position={[0, 1.0, b.depth * 0.5 + 0.075]}
            scale={[0.42, 0.16, 1]}
          >
            <meshBasicMaterial color={b.isCenterBaken ? '#f2ba63' : '#6b5c42'} />
          </mesh>
        </group>
      ))}

      {/* Slate roofs with chimney stacks and dormer accents */}
      {roofs.map((r, idx) => (
        <group key={idx} position={r.pos}>
          <mesh geometry={r.geom}>
            <meshStandardMaterial color="#232f34" roughness={0.88} />
          </mesh>
          <mesh
            geometry={unitBox}
            position={[r.width * 0.25, r.height * 0.72, -0.25]}
            scale={[0.24, 0.55, 0.24]}
          >
            <meshStandardMaterial color="#423632" roughness={0.85} />
          </mesh>
          {idx % 2 === 0 ? (
            <mesh
              geometry={unitBox}
              position={[0, r.height * 0.35, r.depth * 0.28]}
              scale={[0.38, 0.34, 0.36]}
            >
              <meshStandardMaterial color="#313f45" roughness={0.8} />
            </mesh>
          ) : null}
        </group>
      ))}

      {/* Quiet avenue street lamps casting warm curb light */}
      {streetLamps.map((lx, idx) => (
        <group key={idx} position={[lx, 0, -1.6]}>
          <mesh geometry={lampPostGeom} position={[0, 1.15, 0]}>
            <meshStandardMaterial color="#1b2d34" metalness={0.35} roughness={0.6} />
          </mesh>
          <mesh geometry={lampGlobeGeom} position={[0, 2.35, 0]}>
            <meshBasicMaterial color="#e9a23b" />
          </mesh>
        </group>
      ))}

      <instancedMesh
        ref={instancedRef}
        args={[windowGeometry, undefined, windowCount]}
        frustumCulled={false}
      >
        <shaderMaterial
          uniforms={windowUniforms}
          vertexShader={WINDOW_SHADER.vertexShader}
          fragmentShader={WINDOW_SHADER.fragmentShader}
        />
      </instancedMesh>

      {tier !== 'low' ? (
        <ContactShadows
          frames={1}
          position={[0, 0.01, -4]}
          opacity={0.42}
          scale={30}
          blur={2.1}
          far={8}
          resolution={256}
          color="#091a20"
        />
      ) : null}
    </>
  );
}

type HeroStreetCanvasProps = {
  tier: QualityTier;
  frameloop: 'always' | 'demand' | 'never';
  captureMode: boolean;
  contextLost: boolean;
  scrollProgressRef: React.MutableRefObject<number>;
  introTrigger: number;
  onStepDown: () => void;
  onContextLost: () => void;
  onContextRestored: () => void;
  onReady: () => void;
};

export default function HeroStreetCanvas({
  tier,
  frameloop,
  captureMode,
  contextLost,
  scrollProgressRef,
  introTrigger,
  onStepDown,
  onContextLost,
  onContextRestored,
  onReady,
}: HeroStreetCanvasProps) {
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
      camera={{position: [-1.15, 3.65, 9.7], fov: 38, near: 0.2, far: 60}}
      gl={{antialias: true, powerPreference: 'high-performance', alpha: false}}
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
        // Wait two frames across a macrotask so R3F concurrent effects (including
        // EffectComposer setup) and the initial draw complete before revealing 'live'.
        setTimeout(() => {
          requestAnimationFrame(() => requestAnimationFrame(onReady));
        }, 0);
      }}
    >
      <QualityController
        sceneId="hero-street"
        forcedUrlOverride={Boolean(readQualityOverride())}
        onStepDown={onStepDown}
      />
      <StreetWorld
        tier={tier}
        scrollProgressRef={scrollProgressRef}
        introTrigger={introTrigger}
        captureMode={captureMode}
      />
      {tier === 'high' ? (
        <SafeBloomComposer enabled={!contextLost} luminanceThreshold={0.94} intensity={0.42} />
      ) : null}
    </Canvas>
  );
}
