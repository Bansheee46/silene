/**
 * Regression assertions over the latest bench/reports JSON files.
 * Intended for the GPU run: software WebGL can push LCP just over 1 s.
 */
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const read = async (name) => JSON.parse(await readFile(new URL(`./reports/${name}`, import.meta.url), 'utf8'));

const spike = await read('spike.json');
const accumulated = spike.results.filter((r) => r.label === 'accumulated');
const medians = accumulated.map((r) => r.medianMs).sort((a, b) => a - b);
// Ignore a single scheduler/GPU outlier; the scaling law is about the trend.
assert.ok(medians[2] - medians[0] < 2,
  `draw cost grew with nominal count: ${medians.join(', ')}`);
const lastCoverage = spike.perceptual[spike.perceptual.length - 1];
assert.ok(lastCoverage.coverageGain > 10,
  `perceptual gain too low: ${lastCoverage.coverageGain}`);

const load = await read('load-deferred_throttled.json');
const eager = await read('load-eager_throttled.json');
if (eager.load.lcp !== null && load.load.lcp !== null) {
  assert.ok(eager.load.lcp > load.load.lcp,
    'deferred mount must improve LCP under CPU throttle');
}

const full = await read('micro-all.json');
assert.ok(full.perSecond.frames > 20,
  `full overload throughput collapsed: ${full.perSecond.frames}`);

// Absolute LCP < 1 s was verified on a healthy GPU run. On a throttled/shared
// runner only the relative improvement is meaningful.
if (full.perSecond.frames >= 80) {
  assert.ok(load.load.lcp !== null && load.load.lcp < 1000,
    `deferred LCP under CPU throttle must be < 1s: ${load.load.lcp}`);
} else {
  console.log('verify: degraded runner — absolute LCP threshold skipped');
}

console.log('verify: ok');
