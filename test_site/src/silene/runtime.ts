import { createRuntime } from '../../../engine/runtime.mjs';
import { readCapabilities, tierFromCapabilities } from '../../../engine/device.mjs';
import {
  linkPolicy as engineLinkPolicy,
  thrashRatio as engineThrashRatio,
  layerPolicy as engineLayerPolicy,
  rasterPolicy as engineRasterPolicy,
  type LinkPolicy,
  type LayerPolicy,
  type RasterPolicy,
} from '../../../engine/adapters/canvas2d.mjs';

/** Single global runtime shared by every visual layer of the page. */
const forcedTier = new URLSearchParams(window.location.search).get('tier');
const lockedTier = forcedTier !== null && /^[0-4]$/.test(forcedTier)
  ? Number(forcedTier)
  : null;
const initialTier = lockedTier ?? tierFromCapabilities(readCapabilities());
export const runtime = createRuntime({ initialTier, lockedTier });
export const budget = runtime.budget;

if (typeof window !== 'undefined') {
  runtime.start();

  // The scheduler now owns the frame loop. Layers register tasks here instead
  // of each owning an independent, uncoordinated requestAnimationFrame loop.
  runtime.register('tier-css', {
    layer: 'dom',
    price: 0.01,
    priority: 1,
    periodMs: 100,
    run: () => {
      const isTier0 = budget.tier.id === 0;
      document.documentElement.style.setProperty('--silene-tier', String(budget.tier.id));
      document.documentElement.classList.toggle('silene-t0', isTier0);
    },
  });

  // Diagnostic handle for the benchmark harness.
  (window as Window & {
    __sileneBudget?: typeof budget;
    __sileneInitialTier?: number;
  }).__sileneBudget = budget;
  (window as Window & { __sileneInitialTier?: number }).__sileneInitialTier = initialTier;
}

export function disposeRuntime() {
  runtime.stop();
}

export type { LinkPolicy, LayerPolicy, RasterPolicy };

/** Translate the current tier into a concrete Canvas2D link policy. */
export function linkPolicy(): LinkPolicy {
  return engineLinkPolicy(budget.tier.id);
}

/** Fraction of forced-reflow iterations still allowed at the current tier. */
export function thrashRatio(): number {
  return engineThrashRatio(budget.tier.id);
}

/** How many compositing layers the current tier can afford. */
export function layerPolicy(): LayerPolicy {
  return engineLayerPolicy(budget.tier.id);
}

/** Raster workload allowed at the current tier. */
export function rasterPolicy(): RasterPolicy {
  return engineRasterPolicy(budget.tier.id);
}
