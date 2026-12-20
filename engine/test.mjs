import assert from 'node:assert/strict';
import { FrameBudget } from './core/budget.mjs';
import { createRuntime } from './runtime.mjs';
import { tierForFrameTime } from './core/tiers.mjs';
import { Scheduler } from './core/scheduler.mjs';
import { hash11, positionOf } from './particles/field.mjs';
import { microDetail } from './procedural/signature.mjs';
import { tierFromCapabilities } from './device.mjs';
import {
  linkPolicy,
  rasterPolicy,
  SpatialGrid,
  drawLinks,
} from './adapters/canvas2d.mjs';

assert.equal(tierForFrameTime(100).id, 0);
assert.equal(tierForFrameTime(16).id, 3);
assert.equal(tierForFrameTime(11).id, 4);

const budget = new FrameBudget({ initialTier: 3, downgradeAfter: 2, upgradeAfter: 3 });
budget.sample(60);
budget.sample(60);
assert.ok(budget.tier.id < 3, 'slow frames must downgrade after the streak');
budget.sample(8);
budget.sample(8);
budget.sample(8);
assert.ok(budget.tier.id < 4, 'upgrade uses a longer streak than downgrade');
assert.equal(budget.allows('post'), budget.tier.id >= 3);

const order = [];
const tinyBudget = { frameMs: 10, allows: () => true };
const scheduler = new Scheduler({ budget: tinyBudget, now: () => 0 });
scheduler.register('cheap', { layer: 'dom', price: 1, priority: 1, run: () => order.push('cheap') });
scheduler.register('dear', { layer: 'dom', price: 8, priority: 100, run: () => order.push('dear') });
const frame = scheduler.frame();
assert.equal(frame.admitted, 1);
assert.equal(order[0], 'cheap', 'priority per ms wins, not raw priority');

const bounded = new Scheduler({ budget: { frameMs: 1, allows: () => true }, now: () => 0, maxDeferred: 3 });
bounded.register('never', { layer: 'dom', price: 100, priority: 1, run: () => {} });
for (let i = 0; i < 100; i++) bounded.frame();
assert.equal(bounded.deferred.length, 3, 'deferred work must stay bounded');

const locked = new FrameBudget({ lockedTier: 1, initialTier: 4 });
locked.sample(500);
assert.equal(locked.tier.id, 1, 'locked tier must ignore frame pressure');

const runtime = createRuntime({ lockedTier: 2 });
let ran = 0;
runtime.register('probe', { layer: 'dom', price: 0, priority: 1, run: () => { ran++; } });
runtime.scheduler.frame();
assert.equal(ran, 1, 'registered task must run through the shared scheduler');
assert.equal(runtime.stats().tier, 2);

assert.equal(linkPolicy(0).maxLinksPerNode, 0);
assert.equal(linkPolicy(3).maxLinksPerNode, 24);
assert.equal(rasterPolicy(0).blurEnabled, false);
assert.equal(rasterPolicy(4).blurEnabled, true);

const nodes = [{ x: 10, y: 10 }, { x: 20, y: 10 }, { x: 400, y: 400 }];
const grid = new SpatialGrid(500, 500, 50);
grid.rebuild(nodes);
const neighbours = [];
grid.forEachNeighbour(10, 10, (index) => { neighbours.push(index); });
assert.deepEqual(neighbours, [0, 1]);

let strokes = 0;
const fakeCtx = {
  beginPath() {}, moveTo() {}, lineTo() {},
  stroke() { strokes++; },
};
const drawn = drawLinks(fakeCtx, nodes, {
  radius: 50, maxPerNode: 1, styles: ['rgba(0,0,0,1)'], width: 500, height: 500,
});
assert.equal(drawn, 1);
assert.equal(strokes, 1);

assert.equal(hash11(1), hash11(1));
assert.deepEqual(positionOf(42, 1.5, 0.5), positionOf(42, 1.5, 0.5));
assert.notDeepEqual(positionOf(42, 1.5, 0.5), positionOf(43, 1.5, 0.5));
assert.notDeepEqual(positionOf(0, 1.5, 0.5), positionOf(8e9, 1.5, 0.5));
assert.deepEqual(microDetail(7, 0.5), microDetail(7, 0.5));
assert.notDeepEqual(microDetail(7, 0.5), microDetail(8, 0.5));

const baseCaps = {
  hardwareConcurrency: 16, deviceMemoryGB: 8, saveData: false,
  reducedMotion: false, webgl: true, webgl2: true, screenPixels: 2_000_000,
};
assert.equal(tierFromCapabilities(baseCaps), 3);
assert.equal(tierFromCapabilities({ ...baseCaps, webgl: false }), 0);
assert.equal(tierFromCapabilities({ ...baseCaps, hardwareConcurrency: 1, deviceMemoryGB: 0.5 }), 0);
assert.equal(tierFromCapabilities({ ...baseCaps, saveData: true }), 0);
assert.equal(tierFromCapabilities({ ...baseCaps, reducedMotion: true }), 1);
assert.equal(tierFromCapabilities({
  ...baseCaps, hardwareConcurrency: 32, deviceMemoryGB: 16, screenPixels: 4_000_000,
}), 4);

console.log('engine core: ok');
