import { FrameBudget } from './core/budget.mjs';
import { Scheduler } from './core/scheduler.mjs';

/**
 * Whole-page runtime: one budget, one scheduler, one RAF loop.
 * Visual layers register tasks instead of each owning its own animation loop.
 */
export function createRuntime(options = {}) {
  const budget = new FrameBudget({
    ...options,
    initialTier: options.lockedTier ?? options.initialTier ?? 3,
  });
  const scheduler = new Scheduler({ budget });
  const layers = new Map();
  let raf = 0;
  let last = 0;
  let running = false;

  function tick(now) {
    if (last > 0) budget.sample(now - last);
    last = now;
    scheduler.frame();
    if (running) raf = requestAnimationFrame(tick);
  }

  return {
    budget,
    scheduler,
    layers,
    start() {
      if (running) return;
      running = true;
      last = 0;
      raf = requestAnimationFrame(tick);
    },
    stop() {
      running = false;
      cancelAnimationFrame(raf);
    },
    register(id, task) {
      scheduler.register(id, task);
      layers.set(id, task);
    },
    unregister(id) {
      scheduler.unregister(id);
      layers.delete(id);
    },
    stats() {
      return budget.stats();
    },
  };
}
