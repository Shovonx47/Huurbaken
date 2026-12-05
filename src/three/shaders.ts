'use client';

import * as THREE from 'three';

/**
 * Generates a lightweight seeded plaster/limestone roughness texture once on the
 * client so architectural facades feel matte and mineral rather than flat plastic.
 */
export function createPlasterRoughnessTexture(size = 128): THREE.DataTexture {
  const data = new Uint8Array(size * size * 4);
  for (let i = 0; i < size * size; i += 1) {
    const n = Math.sin(i * 12.9898 + (i % size) * 78.233) * 43758.5453;
    const grain = n - Math.floor(n);
    const val = Math.round(188 + grain * 52);
    data[i * 4] = val;
    data[i * 4 + 1] = val;
    data[i * 4 + 2] = val;
    data[i * 4 + 3] = 255;
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 4);
  tex.needsUpdate = true;
  return tex;
}

/** Custom WebGL2 dusk sky gradient shaders. */
export const SKY_BACKDROP_UNIFORMS = {
  uTopColor: {value: new THREE.Color('#091b22')},
  uMidColor: {value: new THREE.Color('#16343f')},
  uHorizonColor: {value: new THREE.Color('#6b4d37')},
  uHorizonStrength: {value: 0.34},
};

export const SKY_BACKDROP_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const SKY_BACKDROP_FRAGMENT = /* glsl */ `
  uniform vec3 uTopColor;
  uniform vec3 uMidColor;
  uniform vec3 uHorizonColor;
  uniform float uHorizonStrength;
  varying vec2 vUv;

  void main() {
    float h = clamp(vUv.y, 0.0, 1.0);
    vec3 sky = mix(uMidColor, uTopColor, smoothstep(0.24, 0.92, h));
    float glow = exp(-pow(max(0.0, h - 0.04) * 5.2, 1.6)) * uHorizonStrength;
    vec3 col = mix(sky, uHorizonColor, clamp(glow, 0.0, 0.45));
    gl_FragColor = vec4(col, 1.0);
  }
`;

/** Instanced Altbau casement window shader with mullion bars, reflection, and warm interior falloff. */
export const WINDOW_SHADER = {
  vertexShader: /* glsl */ `
    attribute float aLit;
    varying float vLit;
    varying vec2 vUv;
    void main() {
      vLit = aLit;
      vUv = uv;
      vec4 mvPosition = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
      gl_Position = projectionMatrix * mvPosition;
    }
  `,
  fragmentShader: /* glsl */ `
    uniform vec3 uDarkGlass;
    uniform vec3 uAmberGlow;
    varying float vLit;
    varying vec2 vUv;

    void main() {
      // Subtle evening sky reflection across unlit panes
      float skyReflect = mix(0.0, 0.14, smoothstep(0.25, 0.95, vUv.y));
      vec3 unlitGlass = uDarkGlass + vec3(0.05, 0.09, 0.12) * skyReflect;

      // Soft warm interior light pooling higher near lower/mid room & dimming toward top lintel
      float roomGrad = mix(1.0, 0.58, smoothstep(0.18, 0.96, vUv.y));
      vec3 warmRoom = uAmberGlow * (0.28 + clamp(vLit, 0.0, 2.2) * 0.46) * roomGrad;

      float glowMix = smoothstep(0.02, 1.15, vLit);
      vec3 paneCol = mix(unlitGlass, warmRoom, glowMix);

      // Authentic Gruenderzeit T-cross casement mullions (dark timber/shadow lines)
      float frame = step(0.08, vUv.x) * step(vUv.x, 0.92) * step(0.06, vUv.y) * step(vUv.y, 0.94);
      float vertBar = 1.0 - smoothstep(0.028, 0.045, abs(vUv.x - 0.5));
      float horzBar = 1.0 - smoothstep(0.022, 0.038, abs(vUv.y - 0.64));
      float mullionMask = clamp(vertBar + horzBar, 0.0, 1.0);

      vec3 outerCasing = mix(vec3(0.12, 0.18, 0.21), vec3(0.28, 0.22, 0.16), glowMix * 0.4);
      vec3 finalCol = mix(outerCasing, paneCol, frame);
      finalCol = mix(finalCol, outerCasing * 0.92, mullionMask * frame * 0.85);

      gl_FragColor = vec4(finalCol, 1.0);
    }
  `,
};

/** Cutaway apartment interior shader: moody evening slate when inactive, warm architectural lamp falloff when active. */
export const ROOM_INTERIOR_SHADER = {
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform float uActive;
    varying vec2 vUv;

    void main() {
      // Soft radial pendant-lamp gradient centered in upper-middle room
      vec2 lampCenter = vec2(0.52, 0.66);
      float d = length((vUv - lampCenter) * vec2(0.95, 1.25));
      float falloff = exp(-d * 2.75);
      float vignette = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x) * smoothstep(0.0, 0.18, vUv.y);

      vec3 duskCorner = vec3(0.065, 0.135, 0.17);
      vec3 duskMid = vec3(0.105, 0.205, 0.25);
      vec3 duskShade = mix(duskCorner, duskMid, falloff * vignette);

      vec3 warmCore = vec3(0.90, 0.64, 0.29);
      vec3 warmWall = vec3(0.28, 0.21, 0.15);
      vec3 litRoom = mix(warmWall, warmCore, clamp(falloff * 0.88 * vignette + 0.08, 0.0, 1.0));

      vec3 col = mix(duskShade, litRoom, clamp(uActive, 0.0, 1.0));
      gl_FragColor = vec4(col, 1.0);
    }
  `,
};

/**
 * WebGL2 live-photograph cinemagraph shader: object-cover UV mapping, smooth step
 * cross-dissolve, gentle architectural optical breathing, and warm window-light shimmer.
 */
export const LIVE_PHOTO_SHADER = {
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D uTexPrev;
    uniform sampler2D uTexCurr;
    uniform float uBlend;
    uniform float uTime;
    uniform vec2 uPan;
    uniform float uPrevAspect;
    uniform float uCurrAspect;
    uniform float uContainerAspect;
    varying vec2 vUv;

    vec2 coverUv(vec2 uv, float texAspect, float containerAspect, float zoom, vec2 offset) {
      vec2 ratio = vec2(
        min(containerAspect / texAspect, 1.0),
        min(texAspect / containerAspect, 1.0)
      );
      vec2 baseUv = vec2(
        uv.x * ratio.x + (1.0 - ratio.x) * 0.5,
        uv.y * ratio.y + (1.0 - ratio.y) * 0.5
      );
      vec2 centered = (baseUv - 0.5) / zoom + 0.5 + offset;
      return clamp(centered, 0.002, 0.998);
    }

    vec3 sampleCinemagraph(sampler2D tex, float texAspect, float time, vec2 pan) {
      float zoom = 1.045 + 0.012 * sin(time * 0.34);
      vec2 drift = vec2(
        sin(time * 0.24) * 0.009 + pan.x * 0.014,
        cos(time * 0.19) * 0.007 + pan.y * 0.011
      );
      vec2 uv = coverUv(vUv, texAspect, uContainerAspect, zoom, drift);
      vec3 col = texture2D(tex, uv).rgb;

      // Isolate naturally warm amber lit regions (window panes, evening blinds, street lamps)
      float warmth = clamp((col.r - col.b) * 1.45 - 0.08, 0.0, 1.0);
      float pulse = 1.0 + warmth * 0.085 * sin(time * 1.05 + uv.x * 3.8 + uv.y * 2.1);
      return col * pulse;
    }

    void main() {
      vec3 prevCol = sampleCinemagraph(uTexPrev, uPrevAspect, uTime, uPan);
      vec3 currCol = sampleCinemagraph(uTexCurr, uCurrAspect, uTime, uPan);
      vec3 col = mix(prevCol, currCol, smoothstep(0.0, 1.0, uBlend));

      // Subtle dark architectural vignette grounding edges without muting center detail
      float dist = length((vUv - 0.5) * vec2(1.05, 1.15));
      float vignette = 1.0 - smoothstep(0.45, 0.92, dist) * 0.18;
      gl_FragColor = vec4(col * vignette, 1.0);
    }
  `,
};

/** Soft feathered diagonal atmospheric twilight wash with zero hard geometry edges. */
export const BEACON_BEAM_SHADER = {
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform vec3 uColor;
    uniform float uOpacity;
    uniform float uTime;
    varying vec2 vUv;

    void main() {
      // Beam emanates softly from right window origin ~(0.88, 0.46) sweeping upper-leftward
      vec2 origin = vec2(0.88, 0.46);
      vec2 delta = vUv - origin;

      // Directional sweep angle breathing slowly
      float sweepAngle = -0.34 + 0.06 * sin(uTime * 0.45);
      vec2 dir = normalize(vec2(-cos(sweepAngle), sin(sweepAngle)));
      vec2 perp = vec2(-dir.y, dir.x);

      float along = dot(delta, dir);
      float across = abs(dot(delta, perp));

      // Conical spread proportional to distance from window, fading smoothly everywhere
      float halfWidth = 0.04 + max(0.0, along) * 0.42;
      float radialFade = exp(-pow(across / halfWidth, 2.0) * 1.45);
      float axialFade = smoothstep(-0.02, 0.08, along) * exp(-max(0.0, along) * 2.15);

      // Zero out cleanly before all four quad borders so edges never clip
      float edgeMask =
        smoothstep(0.0, 0.14, vUv.x) *
        smoothstep(1.0, 0.88, vUv.x) *
        smoothstep(0.0, 0.14, vUv.y) *
        smoothstep(1.0, 0.84, vUv.y);

      float alpha = radialFade * axialFade * edgeMask * uOpacity;
      vec3 beamCol = mix(uColor * 0.85, uColor * 1.25, exp(-max(0.0, along) * 3.5));
      gl_FragColor = vec4(beamCol, clamp(alpha, 0.0, 0.42));
    }
  `,
};

/** Quiet warm dusk atmospheric motes (restrained size and subtle opacity). */
export const DUST_PARTICLE_SHADER = {
  vertexShader: /* glsl */ `
    attribute float aScale;
    attribute float aPhase;
    uniform float uTime;
    uniform float uPixelRatio;
    varying float vAlpha;

    void main() {
      vec3 pos = position;
      pos.x += sin(uTime * 0.18 + aPhase) * 0.25;
      pos.y += cos(uTime * 0.14 + aPhase * 1.3) * 0.18;
      vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
      gl_Position = projectionMatrix * mvPosition;
      gl_PointSize = clamp(aScale * uPixelRatio * (10.5 / max(1.0, -mvPosition.z)), 1.0, 3.8);
      vAlpha = 0.3 + 0.55 * sin(uTime * 0.55 + aPhase);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform vec3 uColor;
    uniform float uOpacity;
    varying float vAlpha;

    void main() {
      vec2 cxy = 2.0 * gl_PointCoord - 1.0;
      float r = dot(cxy, cxy);
      if (r > 1.0) discard;
      float soft = exp(-r * 3.2);
      gl_FragColor = vec4(uColor, soft * vAlpha * uOpacity);
    }
  `,
};
