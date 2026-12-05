/**
 * Tracks live WebGL contexts and exposes Three.js renderer memory counters for
 * automated leak tests without leaking any R3F code into the main bundle.
 */

export const MAX_LIVE_WEBGL_CONTEXTS = 2;

type ContextEntry = {
  id: string;
  forceRelease: () => void;
};

const activeContexts: ContextEntry[] = [];

type MemorySnapshot = {
  geometries: number;
  textures: number;
};

type TelemetryWindow = Window & {
  __huurbakenWebGL?: {
    activeContextIds: string[];
    maxObservedContexts: number;
    memoryByScene: Record<string, MemorySnapshot>;
  };
};

let maxObserved = 0;
const memoryByScene: Record<string, MemorySnapshot> = {};

function syncWindowTelemetry() {
  if (typeof window === 'undefined') return;
  const win = window as TelemetryWindow;
  maxObserved = Math.max(maxObserved, activeContexts.length);
  win.__huurbakenWebGL = {
    activeContextIds: activeContexts.map((c) => c.id),
    maxObservedContexts: maxObserved,
    memoryByScene: {...memoryByScene},
  };
}

export function acquireWebGLContext(id: string, forceRelease: () => void): () => void {
  const existingIdx = activeContexts.findIndex((c) => c.id === id);
  if (existingIdx !== -1) {
    activeContexts.splice(existingIdx, 1);
  }

  // Enforce strict <= 2 live WebGL contexts by releasing the oldest offscreen slot.
  while (activeContexts.length >= MAX_LIVE_WEBGL_CONTEXTS) {
    const oldest = activeContexts.shift();
    oldest?.forceRelease();
  }

  activeContexts.push({id, forceRelease});
  syncWindowTelemetry();

  return () => {
    const idx = activeContexts.findIndex((c) => c.id === id);
    if (idx !== -1) {
      activeContexts.splice(idx, 1);
      delete memoryByScene[id];
      syncWindowTelemetry();
    }
  };
}

export function reportRendererMemory(id: string, geometries: number, textures: number) {
  memoryByScene[id] = {geometries, textures};
  syncWindowTelemetry();
}
