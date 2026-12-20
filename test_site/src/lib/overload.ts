/**
 * OVERLOAD — benchmark workload for the performance engine.
 *
 * The page deliberately contains several independent classes of bottlenecks so
 * an optimizer has something measurable to improve:
 *   - GPU: full-screen multi-pass fractal shaders at high DPR
 *   - CPU: O(n²) particle links and per-frame math
 *   - Layout: forced synchronous reflow on thousands of DOM nodes
 *   - Paint: SVG turbulence/displacement filters, shadowBlur, backdrop-filter
 *   - GC: bounded allocation churn
 *
 * Unlike a memory bomb, this keeps the tab alive long enough to compare runs.
 * Tune with ?intensity=0.25..4 and ?fx=plasma,particles,dom,layout,gc,svg,canvas,blur,matrix,specks
 * Disable everything with ?lite=1. Halt loops at runtime with F10.
 */

export type OverloadCategory =
  | 'plasma' | 'particles' | 'dom' | 'layout' | 'gc'
  | 'svg' | 'canvas' | 'blur' | 'matrix' | 'specks';

export type OverloadProfile = {
  enabled: boolean;
  mobile: boolean;
  intensity: number;
  categories: Set<OverloadCategory>;
  /** deterministic seed so before/after runs see the same scene */
  seed: number;
  dpr: number;
  plasmaOctaves: number;
  plasmaPasses: number;
  particles: number;
  linkRadius: number;
  specks: number;
  matrixStep: number;
  domNodes: number;
  thrashNodes: number;
  blurLayers: number;
  gcObjects: number;
  canvasOverdraw: number;
};

const params = new URLSearchParams(window.location.search);
const lite = params.has('lite') || params.has('safe') || params.get('overload') === '0';

const ua = navigator.userAgent;
const mobile =
  /Android|iPhone|iPad|iPod|Mobile|Silk|Kindle|BlackBerry|Opera Mini/i.test(ua) ||
  (navigator.maxTouchPoints > 1 && Math.min(screen.width, screen.height) < 820);

const rawIntensity = Number(params.get('intensity'));
const intensity = Number.isFinite(rawIntensity) && rawIntensity > 0
  ? Math.min(4, Math.max(0.25, rawIntensity))
  : 1;

const ALL_FX: OverloadCategory[] = [
  'plasma', 'particles', 'dom', 'layout', 'gc', 'svg', 'canvas', 'blur', 'matrix', 'specks',
];
const requestedFx = params.get('fx');
const categories = new Set<OverloadCategory>(requestedFx
  ? requestedFx.split(',').map((s) => s.trim() as OverloadCategory).filter((c) => c.length > 0)
  : ALL_FX);

const deviceDpr = window.devicePixelRatio || 1;
const scale = (n: number) => Math.round(n * intensity);

const common = {
  enabled: !lite,
  mobile,
  intensity,
  categories,
  seed: 0x5eed1234,
};

const desktop: OverloadProfile = {
  ...common,
  dpr: Math.min(4, Math.max(2, deviceDpr * 2 * Math.sqrt(intensity))),
  plasmaOctaves: Math.min(18, scale(10)),
  plasmaPasses: scale(4),
  particles: scale(1400),
  linkRadius: 180,
  specks: scale(400),
  matrixStep: Math.max(4, Math.round(8 / Math.sqrt(intensity))),
  domNodes: scale(1800),
  thrashNodes: scale(220),
  blurLayers: scale(140),
  gcObjects: scale(3000),
  canvasOverdraw: scale(8),
};

const phone: OverloadProfile = {
  ...common,
  dpr: Math.min(3, Math.max(2, deviceDpr * 1.6 * Math.sqrt(intensity))),
  plasmaOctaves: Math.min(18, scale(12)),
  plasmaPasses: scale(5),
  particles: scale(2400),
  linkRadius: 200,
  specks: scale(700),
  matrixStep: Math.max(4, Math.round(6 / Math.sqrt(intensity))),
  domNodes: scale(2600),
  thrashNodes: scale(320),
  blurLayers: scale(180),
  gcObjects: scale(4200),
  canvasOverdraw: scale(10),
};

export const overload: OverloadProfile = lite
  ? {
      enabled: false,
      mobile,
      intensity: 1,
      categories: new Set(),
      seed: 0x5eed1234,
      dpr: Math.min(deviceDpr, 1.5),
      plasmaOctaves: 5,
      plasmaPasses: 1,
      particles: 70,
      linkRadius: 118,
      specks: 48,
      matrixStep: 14,
      domNodes: 0,
      thrashNodes: 0,
      blurLayers: 0,
      gcObjects: 0,
      canvasOverdraw: 0,
    }
  : mobile
    ? phone
    : desktop;

export const hasFx = (category: OverloadCategory) =>
  overload.enabled && overload.categories.has(category);

/** Deterministic LCG so every run renders the same scene. */
export function makeRng(seed = overload.seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

/** Runtime kill switch: F10 stops every overload loop without a reload. */
let running = true;
const listeners = new Set<() => void>();

if (overload.enabled) {
  window.addEventListener('keydown', (event) => {
    if (event.key !== 'F10') return;
    event.preventDefault();
    running = !running;
    document.documentElement.classList.toggle('overload--halted', !running);
    listeners.forEach((fn) => fn());
  });
}

export function overloadRunning() {
  return overload.enabled && running;
}

export function onOverloadToggle(fn: () => void) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
