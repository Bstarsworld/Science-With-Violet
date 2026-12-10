// FastCanvas: the one way every 3D scene on the site starts.
//  1. Shaders compile all at once in the background (KHR_parallel_shader_compile) BEFORE the first frame,
//     instead of one by one with the page frozen. A bouncing rocket shows meanwhile, so kids see motion at once.
//  2. Tablets, phones and slower computers get a "lite" look automatically: no real glass (which draws the
//     whole scene twice every frame), no glow passes, no shadows, fewer pixels. It looks almost the same.
//  3. If a computer still struggles (slow frames after loading), it drops to lite and remembers that.
// Override with ?gfx=lite or ?gfx=full (remembered in localStorage 'swv-gfx').
import React, { Suspense, createContext, lazy, useContext, useEffect, useRef, useState } from 'react';
import { Canvas, useFrame, useThree, type CanvasProps } from '@react-three/fiber';
import type { FxProps } from './FxImpl';
import * as THREE from 'three';

export type Tier = 'full' | 'lite';
const KEY = 'swv-gfx';

function detectTier(): Tier {
  if (typeof window === 'undefined') return 'full';
  try {
    const q = new URLSearchParams(location.search).get('gfx');
    if (q === 'lite' || q === 'full') { localStorage.setItem(KEY, q); return q; }
    const saved = localStorage.getItem(KEY);
    if (saved === 'lite' || saved === 'full') return saved;
  } catch { /* private mode */ }
  const n = navigator as Navigator & { deviceMemory?: number };
  const touch = window.matchMedia?.('(pointer: coarse)').matches;
  if ((n.hardwareConcurrency || 8) <= 4 || (n.deviceMemory || 8) <= 4 || touch) return 'lite';
  // (the graphics chip is checked later on the scene's own WebGL context: making a spare one costs ~0.1-0.4 s)
  return 'full';
}

/** decided once per page load; lite also changes how glass materials are built (see below) */
export const TIER: Tier = detectTier();
export const LITE = TIER === 'lite';

const WEAK_GPU = /swiftshader|llvmpipe|software|mali|adreno|powervr|apple gpu|intel\(r\) (hd|uhd)|intel.*(hd|uhd) graphics/i;
const userChose = () => { try { return !!new URLSearchParams(location.search).get('gfx'); } catch { return false; } };

// Glass everywhere: real "transmission" glass makes three.js draw the whole scene a second time every frame,
// and on the first frames it builds every other shader a second time too (a 1+ second freeze). Our glass stays
// shiny and see-through with clearcoat + reflections, but by plain transparency. Lite also drops the rainbow
// soap-film shader (iridescence).
if (typeof window !== 'undefined') {
  const P = THREE.MeshPhysicalMaterial.prototype as any;
  const tr = Object.getOwnPropertyDescriptor(P, 'transmission');
  const ir = Object.getOwnPropertyDescriptor(P, 'iridescence');
  if (tr?.set && tr.get) {
    Object.defineProperty(P, 'transmission', {
      configurable: true,
      get() { return tr.get!.call(this); },
      set(v: number) { if (v > 0) { this.userData.glassT = v; this.transparent = true; } tr.set!.call(this, 0); },
    });
  }
  if (LITE && ir?.set && ir.get) {
    Object.defineProperty(P, 'iridescence', { configurable: true, get() { return ir.get!.call(this); }, set() { ir.set!.call(this, 0); } });
  }
  P.onBeforeRender = function () {
    const t = this.userData.glassT;
    if (t && !this.userData.glassO) { this.opacity = Math.min(this.opacity, 1 - 0.5 * t); this.depthWrite = false; this.userData.glassO = 1; }
  };
}
/** switching to lite after the scene was built: drop the soap-film shader on what's already there */
const liteify = (scene: THREE.Object3D) => scene.traverse((o) => {
  const m = (o as THREE.Mesh).material as THREE.MeshPhysicalMaterial | THREE.MeshPhysicalMaterial[] | undefined;
  for (const x of Array.isArray(m) ? m : m ? [m] : []) if (x.isMeshPhysicalMaterial && x.iridescence > 0) x.iridescence = 0;
});

const GfxCtx = createContext<{ lite: boolean }>({ lite: LITE });
export const useGfx = () => useContext(GfxCtx);

/** Bloom + vignette, only on computers that can afford them (and only downloaded there) */
const FxImpl = lazy(() => import('./FxImpl'));
export const Fx: React.FC<FxProps> = (p) => {
  const { lite } = useGfx();
  return lite ? null : <Suspense fallback={null}><FxImpl {...p} /></Suspense>;
};

/** compiles every shader in parallel while nothing draws, then starts the frame loop */
const Warmup: React.FC<{ lite: boolean; onReady: () => void; onSlow: () => void }> = ({ lite, onReady, onSlow }) => {
  const { gl, scene, camera, setFrameloop, internal } = useThree();
  const ready = useRef(false);
  useEffect(() => {
    let dead = false;
    internal.frames = 0; // the Canvas starts with frameloop 'never', so nothing draws (and compiles one by one) before this
    const count = () => { let n = 0; scene.traverse(() => { n++; }); return n; };
    const go = async () => {
      if (!lite && !userChose()) {
        try {
          const c = gl.getContext(); const ext = c.getExtension('WEBGL_debug_renderer_info');
          if (ext && WEAK_GPU.test(String(c.getParameter(ext.UNMASKED_RENDERER_WEBGL)))) { liteify(scene); onSlow(); }
        } catch { /* no chip info */ }
      }
      // wait until the scene stops growing (lazy parts have mounted), at most ~1.2 s
      let last = -1;
      for (let i = 0; i < 20 && !dead; i++) {
        await new Promise((r) => setTimeout(r, 60));
        const n = count();
        if (n === last && n > 1) break;
        last = n;
      }
      if (dead) return;
      performance.mark('swv-3d-compile');
      try { await Promise.race([gl.compileAsync(scene, camera), new Promise((r) => setTimeout(r, 6000))]); } catch { /* old browser: compile on first frame */ }
      if (dead) return;
      performance.mark('swv-3d-ready');
      ready.current = true;
      setFrameloop('always');
      requestAnimationFrame(() => requestAnimationFrame(() => !dead && onReady()));
    };
    go();
    return () => { dead = true; };
  }, []);
  // after loading settles, watch the frame rate; really slow → lite next time and right now (pixels + effects)
  const frames = useRef<number[]>([]);
  useFrame((_, dt) => {
    if (!ready.current || frames.current.length > 150) return;
    frames.current.push(dt);
    if (frames.current.length === 150) {
      const s = frames.current.slice(40).sort((a, b) => a - b);
      if (s[Math.floor(s.length / 2)] > 1 / 28) onSlow();
    }
  });
  return null;
};

const Loader: React.FC<{ show: boolean; text: string; dark: boolean }> = ({ show, text, dark }) => (
  <div aria-hidden={!show} className="absolute inset-0 z-[5] grid place-items-center text-center pointer-events-none transition-opacity duration-300"
    style={{ opacity: show ? 1 : 0, background: dark ? 'linear-gradient(#2a1166, #0f0630)' : 'transparent' }}>
    <div><div className="text-6xl animate-bounce">🚀</div><div className="mt-3 font-display text-2xl text-white drop-shadow">{text}</div></div>
  </div>
);

export type FastCanvasProps = CanvasProps & { loading?: string; seeThrough?: boolean };

export function FastCanvas({ children, loading = 'Blasting off…', seeThrough, dpr, shadows, style, ...rest }: FastCanvasProps) {
  const [lite, setLite] = useState(LITE);
  const [ready, setReady] = useState(false);
  const hi = Array.isArray(dpr) ? dpr[1] : (dpr ?? 1.75);
  const useDpr: CanvasProps['dpr'] = lite ? [1, Math.min(1.25, hi)] : dpr;
  const slow = () => {
    if (lite) return;
    try { if (!new URLSearchParams(location.search).get('gfx')) localStorage.setItem(KEY, 'lite'); } catch { /* */ }
    setLite(true);
  };
  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', ...(style as React.CSSProperties) }}>
      <GfxCtx.Provider value={{ lite }}>
        <Canvas {...rest} frameloop="never" dpr={useDpr} shadows={lite ? false : shadows}>
          {children}
          <Warmup lite={lite} onReady={() => setReady(true)} onSlow={slow} />
        </Canvas>
      </GfxCtx.Provider>
      <Loader show={!ready} text={loading} dark={!seeThrough} />
    </div>
  );
}
